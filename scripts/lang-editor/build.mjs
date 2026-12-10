/** @file 将固定版本的 lang 编辑器依赖打包为比较器可直接加载的本地脚本。 */
import {build} from 'esbuild';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

/** 相对脚本定位的构建入口与输出，避免受工作目录影响。 */
const output = new URL('../../docs/assets/js/lang-editor.js', import.meta.url);
await build({entryPoints: [fileURLToPath(new URL('./editor.js', import.meta.url))],
  outfile: fileURLToPath(output), bundle: true, format: 'iife', globalName: 'ComparatorLangEditor',
  target: ['es2020'], minify: true, legalComments: 'inline',
  banner: {js: '/* Lang editor bundle. Source: scripts/lang-editor/editor.js. Licenses: lang-editor.LICENSE.txt. */'}});
await build({entryPoints: [fileURLToPath(new URL('./text-diff.js', import.meta.url))],
  outfile: fileURLToPath(new URL('../../docs/assets/js/text-diff.js', import.meta.url)),
  bundle: true, format: 'iife', globalName: 'ComparatorTextDiff', target: ['es2020'], minify: true,
  banner: {js: '/* Text diff bundle. Source: scripts/lang-editor/text-diff.js. License: lang-editor.LICENSE.txt. */'}});
/** 分发包随附的第三方许可证，不遗漏打包后被消除的许可声明。 */
const packages = ['@codemirror/state', '@codemirror/view', '@codemirror/language', '@codemirror/commands',
  '@codemirror/search', '@lezer/common', '@lezer/lr', '@lezer/highlight',
  'style-mod', 'w3c-keyname', 'crelt', '@marijn/find-cluster-break', 'diff'];
writeFileSync(new URL('../../docs/assets/js/lang-editor.LICENSE.txt', import.meta.url), packages.map(name =>
  name + '\n' + readFileSync(new URL('./node_modules/' + name + '/LICENSE', import.meta.url), 'utf8')).join('\n\n'));
