/** @file lang 编辑器：语法高亮、行号、定位及与页面原文的双向同步。 */
/* global LangI18n */
import {EditorState, Transaction, Compartment} from '@codemirror/state';
import {EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter, drawSelection, placeholder} from '@codemirror/view';
import {HighlightStyle, syntaxHighlighting, StreamLanguage} from '@codemirror/language';
import {defaultKeymap, history, historyKeymap, indentWithTab} from '@codemirror/commands';
import {searchKeymap, highlightSelectionMatches, closeSearchPanel} from '@codemirror/search';
import {tags} from '@lezer/highlight';
import {ideSearch, openSearch} from './search-panel.js';

/** Catppuccin Latte 词法颜色，使用蓝色键名、绿色字符串、桃色数字与紫色常量。 */
const colors = HighlightStyle.define([
  {tag: tags.comment, color: '#9ca0b0'},
  {tag: tags.keyword, color: '#8839ef'},
  {tag: tags.propertyName, color: '#1e66f5'},
  {tag: tags.string, color: '#40a02b'},
  {tag: tags.number, color: '#fe640b'},
  {tag: [tags.bool, tags.null], color: '#8839ef'},
  {tag: [tags.punctuation, tags.bracket], color: '#7c7f93'}
]);

/** 单行 lang 词法：注释、键、等号、格式码及值分别着色。 */
const lang = StreamLanguage.define({
  /** @return {Object} 当前行的词法状态。 */
  startState() { return {value: false}; },
  /**
   * 按 key=value 语法识别当前标记，不将值内括号误当作 lang 结构。
   * @param {StringStream} stream 当前行文本流。
   * @param {Object} state 当前词法状态。
   * @return {string|null} 标记颜色类型。
   */
  token(stream, state) {
    if (stream.sol()) state.value = false;
    if (stream.eatSpace()) return null;
    if (!state.value && stream.peek() === '#') { stream.skipToEnd(); return 'comment'; }
    if (!state.value) {
      if (stream.eat('=')) { state.value = true; return 'operator'; }
      stream.eatWhile(/[^=]/); return 'propertyName';
    }
    if (stream.match(/§[0-9a-fk-or]/i)) return 'keyword';
    stream.next(); stream.eatWhile(/[^§]/); return 'string';
  }
});

/**
 * 创建编辑器，不解析后重写 lang，不改变未编辑的格式或转义。
 * @param {HTMLElement} parent 编辑器挂载节点。
 * @param {Function} onChange 输出 lang 被用户编辑时的回调。
 * @return {Object} 同步文档、跳转行和销毁接口。
 */
export function create(parent, onChange) {
  let synchronizing = false;
  let readOnly = false;
  let lineEnding = '\n';
  let rawDocument = '';
  const states = new Map();
  let navigationFrame = 0;
  let navigationVersion = 0;
  const uiLanguage = new Compartment();

  /**
   * 创建界面语言扩展，不改变编辑文档及其历史。
   * @param {boolean} locked 是否只读。
   * @return {Array<Extension>} 辅助名称及占位提示。
   */
  function languageExtensions(locked) {
    return [EditorView.contentAttributes.of({'aria-label': LangI18n.translate(locked ? '旧版源语言 lang（只读）' : 'lang 输出'), spellcheck: 'false', tabindex: '0'}),
      placeholder(LangI18n.translate('对比或翻译后的 lang'))];
  }

  /** 同步当前及缓存文档的界面语言，保留撤销历史、选区和查找面板。 */
  function refreshLanguage() {
    for (const [locked, state] of states) states.set(locked, state.update({effects: uiLanguage.reconfigure(languageExtensions(locked))}).state);
    view.dispatch({effects: uiLanguage.reconfigure(languageExtensions(readOnly))});
  }

  /**
   * 将编辑事务的位置映射回原文，仅替换改动区间，保留未编辑行的换行符。
   * 新输入的换行采用当前文件首个换行符的写法。
   * @param {ViewUpdate} update 编辑器事务。
   */
  function applyRawChanges(update) {
    const starts = [0];
    for (const match of rawDocument.matchAll(/\r\n|\r|\n/g)) starts.push(match.index + match[0].length);
    const edits = [];
    update.changes.iterChanges((from, to, _newFrom, _newTo, inserted) => {
      const first = update.startState.doc.lineAt(from), last = update.startState.doc.lineAt(to);
      edits.push({from: starts[first.number - 1] + from - first.from,
        to: starts[last.number - 1] + to - last.from, text: inserted.toString().replace(/\n/g, lineEnding)});
    });
    for (const edit of edits.reverse()) rawDocument = rawDocument.slice(0, edit.from) + edit.text + rawDocument.slice(edit.to);
    onChange(rawDocument);
  }

  /** 取消尚未完成的定位，避免连续点击或手动滚动时抢回视口。 */
  function cancelNavigation() {
    navigationVersion++;
    cancelAnimationFrame(navigationFrame);
    navigationFrame = 0;
    view.dom.classList.remove('cm-navigation-arrived');
  }

  /**
   * 为输出或只读原文创建独立状态与撤销历史，长行保留单行并横向滚动。
   * @param {string} value 文档原文。
   * @param {boolean} locked 是否只读。
   * @return {EditorState} 编辑器状态。
   */
  function makeState(value, locked) {
    return EditorState.create({doc: value, extensions: [
      lang, lineNumbers(), history(), drawSelection(), highlightActiveLine(), highlightActiveLineGutter(),
      highlightSelectionMatches({minSelectionLength: 2}),
      syntaxHighlighting(colors),
      EditorState.tabSize.of(2), ideSearch,
      EditorState.readOnly.of(locked), EditorView.editable.of(!locked),
      EditorView.editorAttributes.of(view => ({class: view.state.selection.ranges.some(range => !range.empty) ? 'cm-has-selection' : ''})),
      uiLanguage.of(languageExtensions(locked)),
      keymap.of([...defaultKeymap, ...historyKeymap, ...searchKeymap, indentWithTab]),
      EditorView.updateListener.of(update => {
        if (update.docChanged) cancelNavigation();
        if (update.docChanged && !synchronizing && !readOnly) applyRawChanges(update);
      })
    ]});
  }

  const view = new EditorView({parent, state: makeState('', false)});
  document.addEventListener('lang-ui-change', refreshLanguage);
  for (const event of ['wheel', 'touchstart', 'pointerdown', 'keydown']) view.scrollDOM.addEventListener(event, cancelNavigation, {passive: true});
  return {
    /**
     * 同步外部内容，切换原文时保留输出侧的编辑历史。
     * @param {string} value 待显示原文。
     * @param {boolean} locked 是否只读。
     */
    show(value, locked) {
      rawDocument = value;
      lineEnding = value.match(/\r\n|\r|\n/)?.[0] || '\n';
      synchronizing = true;
      try {
        if (locked !== readOnly) {
          cancelNavigation();
          states.set(readOnly, view.state);
          readOnly = locked;
          view.setState(states.get(locked) || makeState(value, locked));
        }
        const normalized = value.replace(/\r\n?/g, '\n');
        if (view.state.doc.toString() !== normalized) {
          view.dispatch({changes: {from: 0, to: view.state.doc.length, insert: normalized},
            annotations: Transaction.addToHistory.of(false)});
        }
      } finally {
        synchronizing = false;
      }
    },
    /**
     * 定位到行首；差异导航使用短时滚动动画和到达高亮，尊重减少动态效果设置。
     * @param {number} number 一基行号。
     * @param {boolean} animated 是否平滑滚动。
     */
    goToLine(number, animated = false) {
      cancelNavigation();
      const line = view.state.doc.line(Math.max(1, Math.min(number, view.state.doc.lines)));
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!animated || reduced) {
        view.dispatch({selection: {anchor: line.from}, effects: EditorView.scrollIntoView(line.from, {y: 'center', x: 'start'})});
        view.focus();
        return;
      }
      const version = navigationVersion;
      view.dispatch({selection: {anchor: line.from}});
      view.focus();
      view.requestMeasure({
        /** @return {number} 将目标行居中所需的滚动位置。 */
        read() {
          if (version !== navigationVersion) return 0;
          const block = view.lineBlockAt(line.from), scroller = view.scrollDOM;
          return Math.max(0, Math.min(scroller.scrollHeight - scroller.clientHeight,
            scroller.scrollTop + view.documentTop + block.top - scroller.getBoundingClientRect().top - (scroller.clientHeight - block.height) / 2));
        },
        /**
         * 在测量完成后开始滚动，不在布局读取阶段写入样式。
         * @param {number} target 目标滚动位置。
         */
        write(target) {
          if (version !== navigationVersion) return;
          const scroller = view.scrollDOM, from = scroller.scrollTop, left = scroller.scrollLeft, started = performance.now();
          /**
           * 逐帧平滑移动，快速连续定位时由版本标记取消旧动画。
           * @param {number} now 当前帧时间。
           */
          function frame(now) {
            if (version !== navigationVersion) return;
            const progress = Math.min(1, (now - started) / 280), eased = 1 - (1 - progress) ** 3;
            scroller.scrollTop = from + (target - from) * eased;
            scroller.scrollLeft = left * (1 - eased);
            if (progress < 1) navigationFrame = requestAnimationFrame(frame);
            else { navigationFrame = 0; view.dom.classList.add('cm-navigation-arrived'); }
          }
          navigationFrame = requestAnimationFrame(frame);
        }
      });
    },
    /** 在全屏切换等容器尺寸变化后重新测量可见行与选区。 */
    measure() { view.requestMeasure(); },
    /**
     * 从编辑区标题或工具按钮打开查找替换。
     * @param {boolean} replace 是否展开替换行。
     */
    search(replace = false) { openSearch(view, replace); },
    /** 关闭查找栏，供编辑区标题和全屏容器统一响应 Esc。 */
    closeSearch() { closeSearchPanel(view); },
    /** 释放定位动画、编辑器 DOM、事件与观察器。 */
    destroy() {
      cancelNavigation();
      document.removeEventListener('lang-ui-change', refreshLanguage);
      for (const event of ['wheel', 'touchstart', 'pointerdown', 'keydown']) view.scrollDOM.removeEventListener(event, cancelNavigation);
      view.destroy();
    }
  };
}
