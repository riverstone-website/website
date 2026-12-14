import { createServer } from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { readdir, writeFile, unlink } from 'node:fs/promises';
import { extname, resolve, sep, relative } from 'node:path';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { instagramUrl } from '../src/content/instagram-url.js';
import { root, mediaDir, openStore, createToken, tokenHash, hashPassword, verifyPassword } from './store.mjs';

const db = openStore();
const dist = resolve(root, 'dist');
const fields = JSON.parse(readFileSync(resolve(root, 'src/content/fields.json'), 'utf8'));
const adminPath = '/studio-admin';
const secure = process.env.NODE_ENV === 'production';
const origin = process.env.RIVERSTONE_ORIGIN;
if (secure && (!origin || new URL(origin).protocol !== 'https:' || new URL(origin).origin !== origin)) {
  throw new Error('Set RIVERSTONE_ORIGIN to the public HTTPS origin in production.');
}
const cookieName = secure ? '__Host-riverstone' : 'riverstone_session';
const sessionSeconds = 8 * 60 * 60;
const uploadLimit = 15 * 1024 * 1024;
const attempts = new Map();
const mime = {
  '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.html': 'text/html; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif',
  '.gif': 'image/gif', '.ico': 'image/x-icon', '.svg': 'image/svg+xml',
};
const paths = {
  '/': 'home', '/products': 'products', '/frp-planters': 'products', '/gallery': 'gallery',
  '/about': 'story', '/why-choose-us': 'story', '/about-fiberglass': 'materials',
  '/contact': 'contact', '/faqs': 'faq', '/privacy': 'privacy', '/terms': 'terms',
};
const fieldKeys = new Set(fields.flatMap(group => Object.keys(group.text ?? {}).map(key => group.id + '.' + key)));
const instagramFields = fields.flatMap(group => Object.entries(group.text ?? {})
  .filter(([, field]) => field.format === 'instagram-url')
  .map(([key, field]) => [group.id + '.' + key, field.label]));
const imageKeys = new Set(fields.flatMap(group => Object.keys(group.images ?? {}).map(key => group.id + '.' + key)));
const visibilityKeys = new Set(fields.filter(group => group.hide).map(group => group.id));
const defaultText = Object.fromEntries(fields.flatMap(group => Object.entries(group.text ?? {})
  .map(([key, field]) => [group.id + '.' + key, field.value])));

function safeFile(base, path) {
  const file = resolve(base, '.' + path);
  return file.startsWith(base + sep) ? file : null;
}

function existingImage(src) {
  if (!src) return true;
  if (/^\/media\/[a-f0-9-]{36}$/.test(src)) return Boolean(db.prepare('SELECT 1 FROM media WHERE id = ?').get(src.slice(7)));
  try {
    const pathname = decodeURIComponent(src);
    const file = pathname.startsWith('/images/') ? safeFile(resolve(dist, 'images'), pathname.slice(7))
      : pathname === '/riverstone-mark.png' ? resolve(dist, 'riverstone-mark.png') : null;
    return file && mime[extname(file).toLowerCase()]?.startsWith('image/') && statSync(file).isFile();
  } catch { return false; }
}

const shortText = z.string().max(1000);
const imageSource = z.string().max(1200).refine(existingImage, 'Choose an image from the media library.');
const photo = z.object({
  src: imageSource, alt: shortText,
  x: z.number().min(0).max(100), y: z.number().min(0).max(100),
});
const entry = photo.extend({
  id: z.string().min(1).max(100), title: shortText,
  thumbnail: imageSource.optional(),
});
const category = z.object({
  key: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/), label: z.string().trim().min(1).max(160),
  hidden: z.boolean().optional(), coverId: z.string().max(100).optional(), images: z.array(entry),
}).superRefine((value, ctx) => {
  if (new Set(value.images.map(image => image.id)).size !== value.images.length ||
      (value.coverId && !value.images.some(image => image.id === value.coverId))) {
    ctx.addIssue({ code: 'custom', message: 'Invalid image order or cover selection.' });
  }
});
const schema = z.object({
  text: z.record(z.string().refine(key => fieldKeys.has(key)), z.string().max(16000)).superRefine((values, ctx) => {
    for (const [key, label] of instagramFields) {
      const value = values[key]?.trim();
      if (value && (value.length > 2000 || !instagramUrl(value))) {
        ctx.addIssue({ code: 'custom', path: [key], message: `Use an HTTPS Instagram link for ${label}.` });
      }
    }
  }),
  images: z.record(z.string().refine(key => imageKeys.has(key)), photo),
  hidden: z.array(z.string().refine(key => visibilityKeys.has(key))),
  categories: z.array(category).nullable().refine(value => !value || new Set(value.map(item => item.key)).size === value.length),
});
const accountInput = z.object({
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9._-]{2,39}$/),
  password: z.string().min(12).max(256),
});
const noStore = { 'Cache-Control': 'no-store' };

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function respond(res, status, value, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...noStore, ...headers });
  res.end(JSON.stringify(value));
}

async function body(req, limit) {
  if (Number(req.headers['content-length']) > limit) throw new HttpError(413, 'This request is too large.');
  const chunks = [];
  let size = 0;
  // Continue draining the request after an over-limit chunk without buffering it.
  for await (const chunk of req) {
    size += chunk.length;
    if (size <= limit) chunks.push(chunk);
  }
  if (size > limit) throw new HttpError(413, 'This request is too large.');
  return Buffer.concat(chunks, size);
}

async function json(req, validator, limit = 32 * 1024) {
  if (!req.headers['content-type']?.toLowerCase().startsWith('application/json')) {
    throw new HttpError(415, 'Expected a JSON request.');
  }
  const bytes = await body(req, limit);
  let value;
  try { value = JSON.parse(bytes.toString('utf8')); }
  catch { throw new HttpError(400, 'Invalid request data.'); }
  const result = validator.safeParse(value);
  if (!result.success) throw new HttpError(400, result.error.issues[0]?.message || 'Invalid request data.');
  return result.data;
}

function identity(req) {
  const cookie = req.headers.cookie?.split(';').map(value => value.trim())
    .find(value => value.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
  if (!cookie || !/^[A-Za-z0-9_-]{43}$/.test(cookie)) return;
  const id = tokenHash(cookie);
  const user = db.prepare('SELECT admins.id, username, role FROM sessions JOIN admins ON admins.id = admin_id WHERE sessions.id = ? AND expires > ? AND active = 1')
    .get(id, Date.now());
  return user ? { user, id } : undefined;
}

function sessionCookie(token, seconds) {
  return cookieName + '=' + token + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + seconds + (secure ? '; Secure' : '');
}

function adminState() {
  const row = db.prepare('SELECT * FROM content WHERE id = 1').get();
  return { content: JSON.parse(row.draft), revision: row.revision, liveRevision: row.live_revision, publishedAt: row.published_at };
}

function publishedSite() {
  return JSON.parse(db.prepare('SELECT published FROM content WHERE id = 1').get().published);
}

function loginAllowed(req, name) {
  const now = Date.now();
  const key = name + ':' + req.socket.remoteAddress;
  if (attempts.size > 1000) {
    for (const [id, value] of attempts) if (value.until <= now) attempts.delete(id);
    if (attempts.size > 1000 && !attempts.has(key)) throw new HttpError(429, 'Too many sign-in attempts. Try again later.');
  }
  const previous = attempts.get(key);
  const record = previous?.until > now ? previous : { count: 0, until: now + 15 * 60 * 1000 };
  if (record.count >= 8) throw new HttpError(429, 'Too many sign-in attempts. Try again in 15 minutes.');
  record.count++;
  attempts.set(key, record);
  return key;
}

function imageType(bytes) {
  if (bytes.length < 16) return undefined;
  if (bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'image/png';
  if (bytes.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))) return 'image/jpeg';
  if (['GIF87a', 'GIF89a'].includes(bytes.toString('ascii', 0, 6))) return 'image/gif';
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  if (bytes.toString('ascii', 4, 8) === 'ftyp' && ['avif', 'avis'].includes(bytes.toString('ascii', 8, 12))) return 'image/avif';
  if (bytes.subarray(0, 4).equals(Buffer.from('00000100', 'hex'))) return 'image/x-icon';
}

let bundledMedia;
async function listMedia() {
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
  const uploaded = db.prepare('SELECT id, name FROM media ORDER BY rowid DESC').all()
    .map(item => ({ src: '/media/' + item.id, name: item.name }));
  return [...uploaded, ...await bundledMedia];
}

async function api(req, res, url) {
  const { pathname } = url;
  if (pathname === '/api/site/content' && req.method === 'GET') return respond(res, 200, publishedSite());
  if (!pathname.startsWith('/api/admin/')) throw new HttpError(404, 'Endpoint not found.');
  const action = pathname.slice('/api/admin/'.length);
  const method = req.method;
  if (method !== 'GET' && (req.headers.origin !== (origin || 'http://' + req.headers.host) ||
      req.headers['sec-fetch-site'] === 'cross-site')) {
    throw new HttpError(403, 'The request must come from the admin portal.');
  }
  const auth = identity(req);
  if (action === 'session' && method === 'GET') return respond(res, 200, { user: auth?.user ?? null });
  if (action === 'login' && method === 'POST') {
    const { username, password } = await json(req, accountInput);
    const key = loginAllowed(req, username);
    const account = db.prepare('SELECT id, username, role, password FROM admins WHERE username = ? AND active = 1').get(username);
    if (!await verifyPassword(password, account?.password)) throw new HttpError(401, 'Username or password is incorrect.');
    const current = db.prepare('SELECT id, username, role FROM admins WHERE id = ? AND password = ? AND active = 1').get(account.id, account.password);
    if (!current) throw new HttpError(401, 'Username or password is incorrect.');
    attempts.delete(key);
    const token = createToken();
    db.prepare('DELETE FROM sessions WHERE expires <= ? OR id = ?').run(Date.now(), auth?.id ?? '');
    db.prepare('INSERT INTO sessions (id, admin_id, expires) VALUES (?, ?, ?)').run(tokenHash(token), current.id, Date.now() + sessionSeconds * 1000);
    return respond(res, 200, { user: current }, { 'Set-Cookie': sessionCookie(token, sessionSeconds) });
  }
  if (!auth) throw new HttpError(401, 'Sign in to continue.');
  const { user } = auth;
  if (action === 'logout' && method === 'POST') {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(auth.id);
    return respond(res, 200, {}, { 'Set-Cookie': sessionCookie('', 0) });
  }
  if (action === 'content' && method === 'GET') return respond(res, 200, adminState());
  if (['draft', 'publish'].includes(action) && method === 'PUT') {
    const { content, revision } = await json(req, z.object({ content: schema, revision: z.number().int().nonnegative() }), 32 * 1024 * 1024);
    const serialized = JSON.stringify(content);
    const result = action === 'publish'
      ? db.prepare('UPDATE content SET draft = ?, published = ?, revision = revision + 1, live_revision = revision + 1, published_at = ? WHERE id = 1 AND revision = ?')
        .run(serialized, serialized, new Date().toISOString(), revision)
      : db.prepare('UPDATE content SET draft = ?, revision = revision + 1 WHERE id = 1 AND revision = ?').run(serialized, revision);
    if (!result.changes) throw new HttpError(409, 'Someone saved a newer version. Reload before editing again.');
    return respond(res, 200, adminState());
  }
  if (action === 'media' && method === 'GET') return respond(res, 200, await listMedia());
  if (action === 'media' && method === 'POST') {
    if (req.headers['content-type'] !== 'application/octet-stream') throw new HttpError(415, 'Select an image to upload.');
    const bytes = await body(req, uploadLimit);
    const type = imageType(bytes);
    if (!type) throw new HttpError(415, 'Choose a JPG, PNG, WebP, AVIF, GIF or ICO image.');
    const name = url.searchParams.get('name')?.slice(0, 160) || 'Uploaded image';
    const id = randomUUID();
    const file = resolve(mediaDir, id);
    await writeFile(file, bytes, { flag: 'wx', mode: 0o600 });
    try { db.prepare('INSERT INTO media (id, name, type, size) VALUES (?, ?, ?, ?)').run(id, name, type, bytes.length); }
    catch (error) { await unlink(file).catch(() => {}); throw error; }
    return respond(res, 201, { src: '/media/' + id, name });
  }
  if (action === 'password' && method === 'PUT') {
    const { current, password } = await json(req, z.object({ current: z.string().max(256), password: accountInput.shape.password }));
    const account = db.prepare('SELECT password FROM admins WHERE id = ?').get(user.id);
    if (!await verifyPassword(current, account?.password)) throw new HttpError(400, 'Your current password is incorrect.');
    const hash = await hashPassword(password);
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = db.prepare('UPDATE admins SET password = ? WHERE id = ? AND password = ? AND active = 1').run(hash, user.id, account.password);
      if (!result.changes) throw new HttpError(409, 'The account changed. Sign in again.');
      db.prepare('DELETE FROM sessions WHERE admin_id = ? AND id != ?').run(user.id, auth.id);
      db.exec('COMMIT');
    } catch (error) { db.exec('ROLLBACK'); throw error; }
    return respond(res, 200, {});
  }
  if (action === 'users' || /^users\/\d+$/.test(action)) {
    if (user.role !== 'owner') throw new HttpError(403, 'Only the owner can manage accounts.');
    if (action === 'users' && method === 'GET') {
      return respond(res, 200, db.prepare('SELECT id, username, role, active FROM admins ORDER BY username').all());
    }
    if (action === 'users' && method === 'POST') {
      const { username, password } = await json(req, accountInput);
      const result = db.prepare("INSERT OR IGNORE INTO admins (username, password, role) VALUES (?, ?, 'admin')").run(username, await hashPassword(password));
      if (!result.changes) throw new HttpError(409, 'That username already exists.');
      return respond(res, 201, { id: result.lastInsertRowid });
    }
    if (method === 'PATCH' && action !== 'users') {
      const id = Number(action.split('/')[1]);
      const { active, password } = await json(req, z.object({ active: z.boolean().optional(), password: accountInput.shape.password.optional() }));
      const hash = password ? await hashPassword(password) : null;
      db.exec('BEGIN IMMEDIATE');
      try {
        const result = db.prepare("UPDATE admins SET active = COALESCE(?, active), password = COALESCE(?, password) WHERE id = ? AND role = 'admin'")
          .run(active === undefined ? null : Number(active), hash, id);
        if (!result.changes) throw new HttpError(404, 'Admin account not found.');
        if (active === false || password) db.prepare('DELETE FROM sessions WHERE admin_id = ?').run(id);
        db.exec('COMMIT');
      } catch (error) { db.exec('ROLLBACK'); throw error; }
      return respond(res, 200, {});
    }
  }
  throw new HttpError(404, 'Endpoint not found.');
}

function sendFile(req, res, file, type, cache = 'no-cache') {
  const stats = statSync(file, { throwIfNoEntry: false });
  if (!stats?.isFile()) throw new HttpError(404, 'File not found.');
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': stats.size, 'Cache-Control': cache });
  if (req.method === 'HEAD') res.end();
  else createReadStream(file).on('error', () => res.destroy()).pipe(res);
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function servePage(req, res, path) {
  const admin = path === adminPath || path.startsWith(adminPath + '/');
  const content = publishedSite();
  const page = paths[path];
  const hidden = page && content.hidden.includes(page);
  const scope = page && !hidden ? page : 'notFound';
  const text = content.text;
  const icons = content.images;
  const logo = icons['brand.logo']?.src || '/riverstone-mark.png';
  const favicon = icons['brand.favicon']?.src || logo;
  let html = readFileSync(resolve(dist, 'index.html'), 'utf8');
  if (!admin) html = html.replace('<script id="riverstone-content" type="application/json">null</script>',
    () => '<script id="riverstone-content" type="application/json">' + JSON.stringify(content).replaceAll('<', '\\u003c') + '</script>');
  const title = admin ? 'Riverstone Studio Admin' : text[scope + '.seoTitle'] || defaultText[scope + '.seoTitle'] || text['brand.title'];
  const description = text[scope + '.seoDescription'] || defaultText[scope + '.seoDescription'] || text['brand.description'];
  const keywords = text[scope + '.seoKeywords'] || defaultText[scope + '.seoKeywords'] || text['brand.keywords'];
  const share = icons[scope + '.shareImage']?.src || (scope === 'home' ? icons['home.hero.photo']?.src : undefined) || icons['brand.shareImage']?.src;
  function meta(name, value) {
    const tag = new RegExp('(<meta\\\\s+(?:name|property)="' + name + '"\\\\s+content=")[^"]*(")', 'i');
    html = html.replace(tag, (_, start, end) => start + escapeHtml(value) + end);
  }
  if (title !== undefined) {
    html = html.replace(/<title>.*?<\/title>/, () => '<title>' + escapeHtml(title) + '</title>');
    for (const name of ['title', 'og:title', 'twitter:title']) meta(name, title);
  }
  if (description !== undefined) for (const name of ['description', 'og:description', 'twitter:description']) meta(name, description);
  if (keywords !== undefined) meta('keywords', keywords);
  if (share) for (const name of ['og:image', 'twitter:image']) meta(name, new URL(share, origin || 'https://www.riverstonegardendecor.com').href);
  html = html.replace(/(<link rel="(?:icon|apple-touch-icon)")(?: type="[^"]*")? href="[^"]*"/g,
    (_, prefix) => prefix + ' href="' + escapeHtml(favicon) + '"');
  if (admin || hidden || !page) {
    html = html.replace(/(<meta name="robots" content=")[^"]*/, '$1noindex, nofollow');
  }
  html = html.replace(/(<script type="application\/ld\+json">\s*)([\s\S]*?)(<\/script>)/g, (tag, start, raw, end) => {
    try {
      const data = JSON.parse(raw);
      if (data.logo) data.logo = new URL(logo, origin || 'https://www.riverstonegardendecor.com').href;
      if (data.name && text['brand.title'] !== undefined && data.logo) data.name = text['brand.title'];
      return start + JSON.stringify(data).replaceAll('<', '\\u003c') + end;
    } catch { return tag; }
  });
  const status = admin || (page && !hidden) ? 200 : 404;
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', ...(admin ? { 'X-Robots-Tag': 'noindex, nofollow', ...noStore } : {}) });
  res.end(req.method === 'HEAD' ? undefined : html);
}

const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    if (!['GET', 'HEAD'].includes(req.method)) throw new HttpError(405, 'Method not allowed.');
    const path = decodeURIComponent(url.pathname).replace(/\/+$/, '') || '/';
    if (path === '/site.webmanifest') {
      const content = publishedSite();
      const manifest = JSON.parse(readFileSync(resolve(dist, 'site.webmanifest'), 'utf8'));
      manifest.name = content.text['brand.title'] ?? manifest.name;
      manifest.short_name = content.text['brand.name'] ?? manifest.short_name;
      const icon = content.images['brand.favicon']?.src || content.images['brand.logo']?.src;
      if (icon) manifest.icons = [{ src: icon, sizes: 'any' }];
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
      const site = publishedSite();
      const sitemap = readFileSync(resolve(dist, 'sitemap.xml'), 'utf8').replace(/<url>[\s\S]*?<\/url>/g, block => {
        const loc = block.match(/<loc>(.*?)<\/loc>/)?.[1];
        const page = loc && paths[new URL(loc).pathname.replace(/\/+$/, '') || '/'];
        return page && site.hidden.includes(page) ? '' : block;
      });
      res.writeHead(200, { 'Content-Type': mime['.xml'], 'Cache-Control': 'no-cache' });
      return res.end(req.method === 'HEAD' ? undefined : sitemap);
    }
    const type = mime[extname(path).toLowerCase()];
    const file = type && type !== mime['.html'] && safeFile(dist, path);
    if (file && !path.split('/').some(segment => segment.startsWith('.'))) {
      return sendFile(req, res, file, type, path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache');
    }
    return servePage(req, res, path.endsWith('/index.html') ? path.slice(0, -11) || '/' : path);
  } catch (error) {
    if (res.headersSent) return res.destroy();
    if (!(error instanceof HttpError)) console.error(error);
    respond(res, error.status || (error instanceof URIError ? 400 : 500), { message: error instanceof HttpError ? error.message : 'The request could not be completed.' });
  }
});

if (!existsSync(resolve(dist, 'index.html'))) throw new Error('Build the website before starting the server.');
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || '127.0.0.1';
server.listen(port, host, () => console.log('Riverstone listening on http://' + host + ':' + port + adminPath));
