import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import fields from '../src/content/fields.json' with { type: 'json' };
import { instagramUrl } from '../src/content/instagram-url.js';
import { createToken, tokenHash, hashPassword, verifyPassword } from './store.mjs';

const fieldKeys = new Set(fields.flatMap(group => Object.keys(group.text ?? {}).map(key => group.id + '.' + key)));
const instagramFields = fields.flatMap(group => Object.entries(group.text ?? {})
  .filter(([, field]) => field.format === 'instagram-url')
  .map(([key, field]) => [group.id + '.' + key, field.label]));
const imageKeys = new Set(fields.flatMap(group => Object.keys(group.images ?? {}).map(key => group.id + '.' + key)));
const visibilityKeys = new Set(fields.filter(group => group.hide).map(group => group.id));
const accountInput = z.object({
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9._-]{2,39}$/),
  password: z.string().min(12).max(256),
});

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export function apiResponse(status, body, headers = {}) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers } });
}

export function apiFailure(error) {
  if (!(error instanceof HttpError)) console.error(error);
  const status = error instanceof HttpError ? error.status : error instanceof URIError ? 400 : 500;
  return apiResponse(status, { message: error instanceof HttpError ? error.message : 'The request could not be completed.' });
}

async function readBody(req, limit) {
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
  const bytes = await readBody(req, limit);
  let value;
  try { value = JSON.parse(bytes.toString('utf8')); }
  catch { throw new HttpError(400, 'Invalid request data.'); }
  const result = validator.safeParse(value);
  if (!result.success) throw new HttpError(400, result.error.issues[0]?.message || 'Invalid request data.');
  return result.data;
}

export function publishedSite(db) {
  return JSON.parse(db.prepare('SELECT published FROM content WHERE id = 1').get().published);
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

export function createStudioApi({ db, origin, secure = false, hasBundledImage, listBundled,
  media, uploads, maxUploadSize = 15 * 1024 * 1024, commit = async () => {} }) {
  const cookieName = secure ? "__Host-riverstone" : "riverstone_session";
  const sessionSeconds = 8 * 60 * 60;

  function existingImage(src) {
    if (!src) return true;
    if (/^\/media\/[a-f0-9-]{36}$/.test(src)) return Boolean(db.prepare('SELECT 1 FROM media WHERE id = ?').get(src.slice(7)));
    return hasBundledImage(src);
  }

  async function success(status, body, headers) {
    await commit();
    return apiResponse(status, body, headers);
  }

  async function saveImage(bytes, label) {
    if (bytes.length > 15 * 1024 * 1024) throw new HttpError(413, 'Images can be up to 15 MB.');
    const type = imageType(bytes);
    if (!type) throw new HttpError(415, 'Choose a JPG, PNG, WebP, AVIF, GIF or ICO image.');
    const name = label?.slice(0, 160) || 'Uploaded image';
    const id = randomUUID();
    await media.put(id, bytes, type);
    try {
      db.prepare('INSERT INTO media (id, name, type, size) VALUES (?, ?, ?, ?)').run(id, name, type, bytes.length);
    } catch (error) {
      await media.remove(id).catch(() => {});
      throw error;
    }
    try {
      return await success(201, { src: '/media/' + id, name });
    } catch (error) {
      // A storage timeout can occur after saving. Only remove the image on a confirmed conflict.
      if (error instanceof HttpError && error.status === 409) await media.remove(id).catch(() => {});
      throw error;
    }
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

  function loginAllowed(req, name) {
    const now = Date.now();
    const ip = tokenHash(req.socket?.remoteAddress || 'unknown');
    const account = tokenHash(name + ':' + ip);
    db.prepare('DELETE FROM login_attempts WHERE expires <= ?').run(now);
    const lookup = db.prepare('SELECT attempts FROM login_attempts WHERE id = ?');
    if ((lookup.get(ip)?.attempts ?? 0) >= 40 || (lookup.get(account)?.attempts ?? 0) >= 8) {
      throw new HttpError(429, 'Too many sign-in attempts. Try again in 15 minutes.');
    }
    const record = db.prepare('INSERT INTO login_attempts (id, attempts, expires) VALUES (?, 1, ?) ON CONFLICT(id) DO UPDATE SET attempts = attempts + 1');
    const expires = now + 15 * 60 * 1000;
    record.run(ip, expires);
    record.run(account, expires);
    return account;
  }

  return async function api(req, url) {
    const { pathname } = url;
    if (pathname === '/api/site/content' && req.method === 'GET') return success(200, publishedSite(db));
    if (!pathname.startsWith('/api/admin/')) throw new HttpError(404, 'Endpoint not found.');
    const action = pathname.slice('/api/admin/'.length);
    const method = req.method;
    if (method !== 'GET' && (req.headers.origin !== (origin || 'http://' + req.headers.host) ||
        req.headers['sec-fetch-site'] === 'cross-site')) {
      throw new HttpError(403, 'The request must come from the admin portal.');
    }
    const auth = identity(req);
    if (action === 'session' && method === 'GET') return success(200, { user: auth?.user ?? null });
    if (action === 'login' && method === 'POST') {
      const { username, password } = await json(req, accountInput);
      const key = loginAllowed(req, username);
      const account = db.prepare('SELECT id, username, role, password FROM admins WHERE username = ? AND active = 1').get(username);
      if (!await verifyPassword(password, account?.password)) {
        await commit();
        throw new HttpError(401, 'Username or password is incorrect.');
      }
      const current = db.prepare('SELECT id, username, role FROM admins WHERE id = ? AND password = ? AND active = 1').get(account.id, account.password);
      if (!current) throw new HttpError(401, 'Username or password is incorrect.');
      db.prepare('DELETE FROM login_attempts WHERE id = ?').run(key);
      const token = createToken();
      db.prepare('DELETE FROM sessions WHERE expires <= ? OR id = ?').run(Date.now(), auth?.id ?? '');
      db.prepare('INSERT INTO sessions (id, admin_id, expires) VALUES (?, ?, ?)').run(tokenHash(token), current.id, Date.now() + sessionSeconds * 1000);
      return success(200, { user: current }, { 'Set-Cookie': sessionCookie(token, sessionSeconds) });
    }
    if (!auth) throw new HttpError(401, 'Sign in to continue.');
    const { user } = auth;
    if (action === 'logout' && method === 'POST') {
      db.prepare('DELETE FROM sessions WHERE id = ?').run(auth.id);
      return success(200, {}, { 'Set-Cookie': sessionCookie('', 0) });
    }
    if (action === 'content' && method === 'GET') return success(200, adminState());
    if (['draft', 'publish'].includes(action) && method === 'PUT') {
      const { content, revision } = await json(req, z.object({ content: schema, revision: z.number().int().nonnegative() }), 32 * 1024 * 1024);
      const serialized = JSON.stringify(content);
      const result = action === 'publish'
        ? db.prepare('UPDATE content SET draft = ?, published = ?, revision = revision + 1, live_revision = revision + 1, published_at = ? WHERE id = 1 AND revision = ?')
          .run(serialized, serialized, new Date().toISOString(), revision)
        : db.prepare('UPDATE content SET draft = ?, revision = revision + 1 WHERE id = 1 AND revision = ?').run(serialized, revision);
      if (!result.changes) throw new HttpError(409, 'Someone saved a newer version. Reload before editing again.');
      return success(200, adminState());
    }
    if (action === 'media' && method === 'GET') {
      const uploaded = db.prepare('SELECT id, name FROM media ORDER BY rowid DESC').all()
        .map(item => ({ src: '/media/' + item.id, name: item.name }));
      return success(200, [...uploaded, ...await listBundled()]);
    }
    if (action === 'media' && method === 'POST') {
      if (req.headers['content-type'] !== 'application/octet-stream') throw new HttpError(415, 'Select an image to upload.');
      const bytes = await readBody(req, maxUploadSize);
      return saveImage(bytes, url.searchParams.get('name'));
    }
    const upload = uploads && action.match(/^media\/([a-f0-9-]{36})$/);
    if (upload && method === 'PUT') {
      if (req.headers['content-type'] !== 'application/octet-stream') throw new HttpError(415, 'Select an image to upload.');
      const index = z.coerce.number().int().min(0).max(4).safeParse(url.searchParams.get('part'));
      if (!index.success || !url.searchParams.has('part')) throw new HttpError(400, 'Invalid image part.');
      await uploads.put(user.id, upload[1], index.data, await readBody(req, maxUploadSize));
      return success(200, {});
    }
    if (upload && method === 'POST') {
      const { name, parts } = await json(req, z.object({ name: shortText, parts: z.number().int().min(2).max(5) }));
      const bytes = await uploads.assemble(user.id, upload[1], parts);
      const result = await saveImage(bytes, name);
      await uploads.clear(user.id, upload[1], parts);
      return result;
    }
    if (upload && method === 'DELETE') {
      await uploads.clear(user.id, upload[1], 5);
      return success(200, {});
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
      return success(200, {});
    }
    if (action === 'users' || /^users\/\d+$/.test(action)) {
      if (user.role !== 'owner') throw new HttpError(403, 'Only the owner can manage accounts.');
      if (action === 'users' && method === 'GET') {
        return success(200, db.prepare('SELECT id, username, role, active FROM admins ORDER BY username').all());
      }
      if (action === 'users' && method === 'POST') {
        const { username, password } = await json(req, accountInput);
        const result = db.prepare("INSERT OR IGNORE INTO admins (username, password, role) VALUES (?, ?, 'admin')").run(username, await hashPassword(password));
        if (!result.changes) throw new HttpError(409, 'That username already exists.');
        return success(201, { id: result.lastInsertRowid });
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
        return success(200, {});
      }
    }
    throw new HttpError(404, 'Endpoint not found.');
  };
}
