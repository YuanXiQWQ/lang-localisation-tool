/** @file 界面语言选择、消息插值及 Vue 绑定；文件翻译语言独立管理。 */
/** 页面共用的界面本地化服务。 */
const LangI18n = (() => {
  /** 仅保存界面语言，不保存文件、凭据或翻译内容。 */
  const storageKey = 'lang-localisation-tool.ui-language';
  /** 已加载的词典与正在请求的词典，供页面内切换复用。 */
  const catalogs = new Map();
  const requests = new Map();
  let locale = initialLocale();

  /**
   * 从相对页面路径加载指定语言，预编译含参数的状态消息。
   * @param {string} language 受支持的语言代码。
   * @return {Promise<void>} 字典加载完成，失败后允许重试。
   */
  async function loadCatalog(language) {
    if (catalogs.has(language)) return;
    if (requests.has(language)) return requests.get(language);

    const request = fetch(`./assets/locales/${language}.json`, {signal: AbortSignal.timeout(5000)})
      .then(async response => {
        if (!response.ok) throw new Error(`Cannot load locale ${language} (HTTP ${response.status})`);
        const data = await response.json();
        if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error(`Invalid locale ${language}`);
        const messages = new Map(Object.entries(data));
        if (!messages.size || [...messages.values()].some(value => typeof value !== 'string')) throw new Error(`Invalid messages in locale ${language}`);
        const patterns = [...messages.keys()].filter(key => /\{\d+\}/.test(key)).map(key => ({key,
          expression: new RegExp('^' + key.split(/\{\d+\}/).map(escapePattern).join('([\\s\\S]*?)') + '$')}));
        catalogs.set(language, {messages, patterns});
      });
    requests.set(language, request);
    try { await request; } finally { requests.delete(language); }
  }

  /** 加载首屏语言；资源不可用时仍可用简体中文界面操作。 */
  async function initialize() {
    try {
      await loadCatalog(locale);
    } catch {
      locale = 'zh-CN';
    }
  }

  /**
   * 将文案中的正则特殊字符作为普通字符匹配。
   * @param {string} value 文案片段。
   * @return {string} 安全的正则片段。
   */
  function escapePattern(value) { return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  /**
   * 统一受支持的语言代码；未知语言不视为显式选择。
   * @param {string} value 语言代码。
   * @return {string|null} 受支持的代码。
   */
  function normalize(value) {
    const code = String(value || '').toLowerCase();
    if (/^zh-(tw|hk|mo|hant)(-|$)/.test(code)) return 'zh-TW';
    if (/^zh($|-)/.test(code)) return 'zh-CN';
    if (/^en($|-)/.test(code)) return 'en';
    return null;
  }

  /**
   * 按链接参数、已保存选择和浏览器偏好确定初始语言。
   * @return {string} 初始界面语言。
   */
  function initialLocale() {
    const requested = normalize(new URLSearchParams(globalThis.location?.search || '').get('lang'));
    if (requested) return requested;
    try { const saved = normalize(globalThis.localStorage?.getItem(storageKey)); if (saved) return saved; } catch { /* 浏览器禁用存储时沿用语言检测。 */ }
    for (const language of globalThis.navigator?.languages || [globalThis.navigator?.language]) {
      const supported = normalize(language); if (supported) return supported;
    }
    return 'en';
  }

  /**
   * 插入原样参数，不将文件名、键名或原文再次当作界面文案。
   * @param {string} template 目标语言模板。
   * @param {Array<*>} values 参数。
   * @return {string} 完整消息。
   */
  function interpolate(template, values) { return template.replace(/\{(\d+)\}/g, (match, index) => values[index] === undefined ? match : String(values[index])); }

  /**
   * 翻译显式标记的界面文案或现有状态消息，不操作 DOM 和用户文件。
   * @param {*} value 文案键或界面状态文本。
   * @param {Array<*>} values 显式模板参数。
   * @param {string} language 目标界面语言。
   * @return {*} 翻译后的消息；数字及未知服务响应保持原样。
   */
  function translate(value, values = [], language = locale) {
    if (typeof value !== 'string') return value;
    const catalog = catalogs.get(language);
    if (!catalog) return interpolate(value, values);
    const {messages, patterns} = catalog;
    if (messages.has(value)) return interpolate(messages.get(value), values);
    for (const {key, expression} of patterns) {
      const match = expression.exec(value);
      if (!match) continue;
      const args = match.slice(1);
      if (key.startsWith('翻译结果数量不符：') && args[1] === '非数组') args[1] = translate(args[1], [], language);
      if (key.startsWith('翻译结果结构校验失败（')) {
        if (/^第 \d+ 项$/.test(args[0])) args[0] = translate(args[0], [], language);
        if (args[1] === '零个占位符') args[1] = translate(args[1], [], language);
      }
      // 这些消息仅封装内部错误，参数是另一条错误消息而非文件正文。
      if (['翻译失败：{0}', '校对响应不符合要求：{0}', 'API 错误：{0}'].includes(key)) {
        const reason = key === 'API 错误：{0}' && [...messages.keys()].find(entry => !/\{\d+\}/.test(entry) && args[0].startsWith(entry + '（'));
        args[0] = reason ? messages.get(reason) + args[0].slice(reason.length) : translate(args[0], [], language);
      }
      return interpolate(messages.get(key), args);
    }
    return value;
  }

  /**
   * 翻译模型选项的界面标签，保留服务返回的模型 ID。
   * @param {string} label 模型选项。
   * @param {string} language 界面语言。
   * @return {string} 显示标签。
   */
  function modelLabel(label, language = locale) {
    return label.replace(/（([^（）]+)）$/, (_, tags) => (language === 'en' ? ' (' : '（') +
      tags.split('，').map(tag => translate(tag, [], language)).join(language === 'en' ? ', ' : '，') + (language === 'en' ? ')' : '）'));
  }

  /**
   * 更新可访问语言和标题，可选择保存偏好并更新分享链接。
   * @param {string} language 受支持语言。
   * @param {boolean} persist 是否保存手动选择。
   */
  function setLocale(language, persist = false) {
    locale = normalize(language) || 'en';
    document.documentElement.lang = locale;
    document.title = translate('Minecraft lang 本地化工具');
    if (persist) {
      try { localStorage.setItem(storageKey, locale); } catch { /* 存储不可用不影响当前界面。 */ }
      try { const url = new URL(location.href); url.searchParams.set('lang', locale); history.replaceState(history.state, '', url); } catch { /* file:// 或受限历史接口仍可切换界面。 */ }
    }
    document.dispatchEvent(new CustomEvent('lang-ui-change'));
  }

  /** Vue 混入仅更改界面状态，不触碰翻译任务及编辑器内容。 */
  const mixin = {
    /** @return {Object} 初始界面语言及导航菜单状态。 */
    data() { return {uiLocale: locale, languageMenuOpen: false, pendingUiLocale: null, languageLoadFailed: false,
      uiLanguages: [{code: 'zh-CN', label: '简体中文'}, {code: 'zh-TW', label: '臺灣正體'}, {code: 'en', label: 'English'}]}; },
    computed: {
      /** @return {string} 以该语言原名显示的当前选项。 */
      currentUiLanguage() { return this.uiLanguages.find(language => language.code === this.uiLocale).label; }
    },
    /** 初始化页面语言及菜单外部关闭事件，不重写 README 入口参数。 */
    mounted() {
      setLocale(this.uiLocale);
      document.addEventListener('pointerdown', this.dismissLanguageMenu);
      document.addEventListener('focusin', this.dismissLanguageMenu);
    },
    /** 移除菜单事件，避免卸载后继续处理点击及焦点。 */
    beforeUnmount() {
      document.removeEventListener('pointerdown', this.dismissLanguageMenu);
      document.removeEventListener('focusin', this.dismissLanguageMenu);
    },
    methods: {
      /**
       * 按当前响应式语言取得文案。
       * @param {*} key 文案键或状态消息。
       * @param {Array<*>} values 插值参数。
       * @return {*} 显示文案。
       */
      t(key, values) { return translate(key, values, this.uiLocale); },
      /**
       * 显示模型 ID 及本地化标签。
       * @param {string} label 原始选项标签。
       * @return {string} 本地化选项标签。
       */
      modelLabel(label) { return modelLabel(label, this.uiLocale); },
      /**
       * 加载所选语言后切换界面，较早的请求不会覆盖新的选择。
       * @param {string} language 选择的界面语言。
       * @return {Promise<void>} 语言切换操作。
       */
      async setUiLocale(language) {
        const nextLocale = normalize(language);
        if (!nextLocale || this.pendingUiLocale === nextLocale) return;
        this.pendingUiLocale = nextLocale;
        this.languageLoadFailed = false;
        try {
          if (!catalogs.has(nextLocale)) await loadCatalog(nextLocale);
          if (this.pendingUiLocale !== nextLocale) return;
          this.uiLocale = nextLocale;
          setLocale(nextLocale, true);
          this.closeLanguageMenu(this.languageMenuOpen);
        } catch {
          if (this.pendingUiLocale === nextLocale) this.languageLoadFailed = true;
        } finally {
          if (this.pendingUiLocale === nextLocale) this.pendingUiLocale = null;
        }
      },
      /**
       * 打开语言菜单，将焦点移到指定项或当前语言。
       * @param {number} index 选项索引；负值表示当前语言。
       */
      async openLanguageMenu(index = -1) {
        this.languageMenuOpen = true;
        await this.$nextTick();
        const items = this.$refs.languageMenu?.querySelectorAll('[role=menuitemradio]');
        const selected = index < 0 ? this.uiLanguages.findIndex(language => language.code === this.uiLocale) : index;
        items?.[selected]?.focus();
      },
      /** 打开或关闭导航栏菜单。 */
      toggleLanguageMenu() { this.languageMenuOpen ? this.closeLanguageMenu(true) : this.openLanguageMenu(); },
      /**
       * 关闭菜单，必要时将键盘焦点还给入口。
       * @param {boolean} restoreFocus 是否恢复入口焦点。
       */
      closeLanguageMenu(restoreFocus = false) {
        this.languageMenuOpen = false;
        if (restoreFocus) this.$refs.languageToggle?.focus();
      },
      /**
       * 点击或聚焦到菜单外部时关闭，不夺取目标控件焦点。
       * @param {Event} event 指针或焦点事件。
       */
      dismissLanguageMenu(event) {
        if (this.languageMenuOpen && !this.$refs.languageControl?.contains(event.target)) this.closeLanguageMenu();
      },
      /**
       * 提供方向键、首尾项、Esc 和 Tab 操作，不干扰原生 Enter／空格激活。
       * @param {KeyboardEvent} event 菜单或入口的键盘事件。
       */
      handleLanguageMenuKeydown(event) {
        if (event.key === 'Escape' && this.languageMenuOpen) {
          event.preventDefault(); event.stopPropagation(); this.closeLanguageMenu(true); return;
        }
        if (event.key === 'Tab' && this.languageMenuOpen) { this.closeLanguageMenu(true); return; }
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        if (!this.languageMenuOpen) {
          this.openLanguageMenu(['ArrowUp', 'End'].includes(event.key) ? this.uiLanguages.length - 1 : 0); return;
        }
        const items = Array.from(this.$refs.languageMenu.querySelectorAll('[role=menuitemradio]'));
        const current = items.indexOf(document.activeElement);
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 :
          (current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        items[next].focus();
      }
    }
  };
  return {initialize, translate, modelLabel, normalize, mixin, get locale() { return locale; }};
})();
