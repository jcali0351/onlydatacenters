/* Local Journal preview. Does not install to the CMS or write production files.
 * Usage: node tools/preview-journal.js SHELL_DIR OUT_DIR [PORT] [--scale]
 * SHELL_DIR must contain news.html and index.html.
 * --scale adds a local fixture of 100 news posts, 4 December posts and a development-journal series. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const https = require('node:https');
const {buildPages} = require('./journal-render');
const {scalePosts} = require('./journal-scale-fixture');
const root = path.resolve(__dirname, '..');
const source = process.argv[2];
const out = process.argv[3];
const port = Number(process.argv[4] && process.argv[4] !== '--scale' ? process.argv[4] : 4177);
const scale = process.argv.includes('--scale');
if (!source || !out) {
  console.error('Usage: node tools/preview-journal.js SHELL_DIR OUT_DIR [PORT]');
  process.exit(1);
}
fs.mkdirSync(out, {recursive:true});
const basePosts = JSON.parse(fs.readFileSync(path.join(root,'data/editorial/posts.json'),'utf8'));
const pages = buildPages(
  fs.readFileSync(path.join(source,'news.html'),'utf8'),
  fs.readFileSync(path.join(source,'index.html'),'utf8'),
  scale ? {posts: scalePosts(basePosts)} : {}
);
for (const [name, html] of Object.entries(pages)) fs.writeFileSync(path.join(out, name), html);
const localStatic = new Set(['/static/css/odc-blog.css','/static/js/odc-blog.js','/static/fonts/archivo-variable.woff2']);
function send(res, status, body, type) {
  res.writeHead(status, {'content-type': type || 'text/plain; charset=utf-8', 'cache-control': 'no-store'});
  res.end(body);
}
function proxy(req, res) {
  const url = 'https://odcmatrix.com' + req.url;
  https.get(url, {headers:{'user-agent':'ODC-Journal-Preview'}}, pres => {
    res.writeHead(pres.statusCode || 502, {'content-type': pres.headers['content-type'] || 'application/octet-stream'});
    pres.pipe(res);
  }).on('error', err => send(res, 502, String(err)));
}
const mime = {'.html':'text/html; charset=utf-8','.xml':'application/rss+xml; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp','.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png','.json':'application/json'};
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  const clean = decodeURIComponent(url.pathname);
  if (clean === '/') { res.writeHead(302, {Location:'/blog.html'}); return res.end(); }
  const generated = clean === '/' ? 'blog.html' : clean.slice(1);
  const localPage = path.join(out, generated);
  if (pages[generated] || fs.existsSync(localPage) && /\.(html|xml|json)$/.test(generated)) {
    if (fs.existsSync(localPage)) return send(res, 200, fs.readFileSync(localPage), mime[path.extname(localPage)] || 'text/plain');
  }
  if (localStatic.has(clean) || clean.startsWith('/static/media/') || clean.startsWith('/static/fonts/')) {
    const file = path.join(root, clean);
    if (fs.existsSync(file)) return send(res, 200, fs.readFileSync(file), mime[path.extname(file)] || 'application/octet-stream');
  }
  proxy(req, res);
}).listen(port, '127.0.0.1', () => {
  console.log('Journal preview http://127.0.0.1:' + port + '/blog.html');
});
