/** @file 校验、构建及预览 lang 本地化工具的静态发布资源。 */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {execFileSync} = require('node:child_process');
/** 源码和静态资源根目录。 */
const root = path.resolve(__dirname, '..');
const docs = path.join(root, 'docs');

/**
 * 验证页面引用的本地资源及所有 JavaScript 语法，适用于源码和部署产物。
 * @param {string} directory 静态站点目录。
 */
function validate(directory = docs) {
  for (const file of ['index.html', '.nojekyll', 'assets/js/lang-editor.LICENSE.txt', 'assets/images/NOTICE.md']) {
    if (!fs.existsSync(path.join(directory, file))) throw new Error('缺少发布文件：' + file);
  }
  const html = fs.readFileSync(path.join(directory, 'index.html'), 'utf8');
  for (const match of html.matchAll(/\s(?:src|href)="([^"#]+)"/g)) {
    if (/^(?:https?:|data:)/.test(match[1])) continue;
    const file = path.resolve(directory, match[1]);
    if (!file.startsWith(path.resolve(directory) + path.sep) || !fs.statSync(file).isFile()) throw new Error('无效本地资源：' + match[1]);
  }
  for (const file of fs.readdirSync(path.join(directory, 'assets/js')).filter(file => file.endsWith('.js'))) {
    execFileSync(process.execPath, ['--check', path.join(directory, 'assets/js', file)], {stdio: 'pipe', windowsHide: true});
  }
}

/**
 * 将已验证的页面与本地资源复制到独立输出目录，禁止覆盖仓库或源码。
 * @param {string} directory 输出目录。
 */
function build(directory) {
  const output = path.resolve(directory);
  if (output === root || output === docs || root.startsWith(output + path.sep) || output.startsWith(docs + path.sep) ||
      output === path.join(root, 'scripts') || output.startsWith(path.join(root, 'scripts') + path.sep) ||
      output === path.join(root, '.git') || output.startsWith(path.join(root, '.git') + path.sep)) throw new Error('不能覆盖源码或仓库目录。');
  validate();
  fs.cpSync(docs, output, {recursive: true});
  validate(output);
}

/**
 * 在本机提供禁用缓存的预览，支持以部署子路径验证相对资源地址。
 * @param {number} port 端口，零表示自动分配。
 * @param {string} directory 静态文件目录。
 * @return {http.Server} 本地 HTTP 服务。
 */
function serve(port = 0, directory = docs) {
  const base = path.resolve(directory);
  const server = http.createServer((request, response) => {
    try {
      const name = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
      const file = path.resolve(base, '.' + (name.endsWith('/') ? name + 'index.html' : name));
      if (!file.startsWith(base + path.sep)) { response.writeHead(403).end(); return; }
      const types = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png'};
      const content = fs.readFileSync(file);
      response.writeHead(200, {'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store'});
      response.end(content);
    } catch (error) { response.writeHead(error.code === 'ENOENT' ? 404 : 500).end('无法加载页面资源'); }
  });
  server.listen(port, '127.0.0.1', () => process.stdout.write('http://127.0.0.1:' + server.address().port + '/\n'));
  return server;
}

module.exports = {validate, build, serve};
if (require.main === module) {
  if (process.argv[2] === '--serve') serve(Number(process.argv[3]) || 0);
  else if (process.argv[2] === '--validate') validate();
  else build(process.argv[2] || path.join(root, '临时文件/本地化构建'));
}
