import { createServer } from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { readdir, writeFile, unlink } from 'node:fs/promises';
import { extname, resolve, sep, relative } from 'node:path';
import { root, mediaDir, openStore } from './store.mjs';
import { createStudioApi, apiFailure, HttpError, publishedSite } from './api.mjs';
import { adminPath, renderPage, renderManifest, renderSitemap } from './pages.mjs';

const db = openStore();
const dist = resolve(root, 'dist');
const secure = process.env.NODE_ENV === 'production';
const origin = process.env.RIVERSTONE_ORIGIN;
if (secure && (!origin || new URL(origin).protocol !== 'https:' || new URL(origin).origin !== origin)) {
  throw new Error('Set RIVERSTONE_ORIGIN to the public HTTPS origin in production.');
}
const mime = {
  '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.html': 'text/html; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif',
  '.gif': 'image/gif', '.ico': 'image/x-icon', '.svg': 'image/svg+xml',
};
function safeFile(base, path) {
  const file = resolve(base, '.' + path);
  return file.startsWith(base + sep) ? file : null;
}

function hasBundledImage(src) {
  try {
    const pathname = decodeURIComponent(src);
    const file = pathname.startsWith('/images/') ? safeFile(resolve(dist, 'images'), pathname.slice(7))
      : pathname === '/riverstone-mark.png' ? resolve(dist, 'riverstone-mark.png') : null;
    return file && mime[extname(file).toLowerCase()]?.startsWith('image/') && statSync(file).isFile();
  } catch { return false; }
}

let bundledMedia;
async function listBundled() {
  bundledMedia ??= (async () => {
    const files = await readdir(resolve(dist, 'images'), { recursive: true, withFileTypes: true });
    return [
      { src: '/riverstone-mark.png', name: 'Riverstone mark' },
      ...files.filter(file => file.isFile() && mime[extname(file.name).toLowerCase()]?.startsWith('image/'))
        .map(file => ({
          src: '/' + relative(dist, resolve(file.parentPath, file.name)).split(sep).map(encodeURIComponent).join('/'),
          name: file.name,
        })).sort((a, b) => a.src.localeCompare(b.src)),
    ];
  })();
  return bundledMedia;
}

const api = createStudioApi({ db, origin, secure, hasBundledImage, listBundled,
  media: {
    put: (id, bytes) => writeFile(resolve(mediaDir, id), bytes, { flag: 'wx', mode: 0o600 }),
    remove: id => unlink(resolve(mediaDir, id)),
  },
});

async function sendApi(res, response) {
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(await response.text());
}

function sendFile(req, res, file, type, cache = 'no-cache') {
  const stats = statSync(file, { throwIfNoEntry: false });
  if (!stats?.isFile()) throw new HttpError(404, 'File not found.');
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': stats.size, 'Cache-Control': cache });
  if (req.method === 'HEAD') res.end();
  else createReadStream(file).on('error', () => res.destroy()).pipe(res);
}

const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/api/')) return await sendApi(res, await api(req, url));
    if (!['GET', 'HEAD'].includes(req.method)) throw new HttpError(405, 'Method not allowed.');
    const path = decodeURIComponent(url.pathname).replace(/\/+$/, '') || '/';
    if (path === '/site.webmanifest') {
      const content = publishedSite(db);
      const manifest = renderManifest(readFileSync(resolve(dist, 'site.webmanifest'), 'utf8'), content);
      res.writeHead(200, { 'Content-Type': mime['.webmanifest'], 'Cache-Control': 'no-cache' });
      return res.end(req.method === 'HEAD' ? undefined : JSON.stringify(manifest));
    }
    if (path.startsWith('/media/')) {
      const id = path.slice(7);
      const item = /^[a-f0-9-]{36}$/.test(id) && db.prepare('SELECT type FROM media WHERE id = ?').get(id);
      if (!item) throw new HttpError(404, 'Image not found.');
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
      return sendFile(req, res, resolve(mediaDir, id), item.type, 'public, max-age=31536000, immutable');
    }
    if (path === '/sitemap.xml') {
      const site = publishedSite(db);
      const sitemap = renderSitemap(readFileSync(resolve(dist, 'sitemap.xml'), 'utf8'), site);
      res.writeHead(200, { 'Content-Type': mime['.xml'], 'Cache-Control': 'no-cache' });
      return res.end(req.method === 'HEAD' ? undefined : sitemap);
    }
    const type = mime[extname(path).toLowerCase()];
    const file = type && type !== mime['.html'] && safeFile(dist, path);
    if (file && !path.split('/').some(segment => segment.startsWith('.'))) {
      return sendFile(req, res, file, type, path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache');
    }
    const route = path.endsWith('/index.html') ? path.slice(0, -11) || '/' : path;
    const page = renderPage(readFileSync(resolve(dist, 'index.html'), 'utf8'), publishedSite(db), route, origin);
    res.writeHead(page.status, page.headers);
    return res.end(req.method === 'HEAD' ? undefined : page.html);
  } catch (error) {
    if (res.headersSent) return res.destroy();
    return await sendApi(res, apiFailure(error));
  }
});

if (!existsSync(resolve(dist, 'index.html'))) throw new Error('Build the website before starting the server.');
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || '127.0.0.1';
server.listen(port, host, () => console.log('Riverstone listening on http://' + host + ':' + port + adminPath));
