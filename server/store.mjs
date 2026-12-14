import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { DatabaseSync } from 'node:sqlite';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const dataDir = resolve(process.env.RIVERSTONE_DATA_DIR || join(root, '.riverstone-data'));
export const mediaDir = join(dataDir, 'media');
export const emptyContent = { text: {}, images: {}, hidden: [], categories: null };
const derive = promisify(scrypt);

export function openStore() {
  mkdirSync(mediaDir, { recursive: true, mode: 0o700 });
  return openDatabase(join(dataDir, 'site.sqlite'));
}

export function openDatabase(filename, { snapshot = false } = {}) {
  const db = new DatabaseSync(filename);
  db.exec(`
    PRAGMA journal_mode = ${snapshot ? 'DELETE' : 'WAL'};
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS content (
      id INTEGER PRIMARY KEY CHECK (id = 1), draft TEXT NOT NULL, published TEXT NOT NULL,
      revision INTEGER NOT NULL DEFAULT 0, live_revision INTEGER NOT NULL DEFAULT 0,
      published_at TEXT
    );
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, password TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('owner','admin')), active INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY, admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
      expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS media (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, type TEXT NOT NULL, size INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS login_attempts (
      id TEXT PRIMARY KEY, attempts INTEGER NOT NULL, expires INTEGER NOT NULL
    );
  `);
  db.prepare('INSERT OR IGNORE INTO content (id, draft, published) VALUES (1, ?, ?)')
    .run(JSON.stringify(emptyContent), JSON.stringify(emptyContent));
  return db;
}

export function tokenHash(token) {
  return createHash('sha256').update(token).digest('hex');
}

export function createToken() {
  return randomBytes(32).toString('base64url');
}

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = await derive(password, salt, 64);
  return `${salt}:${hash.toString('hex')}`;
}

export async function verifyPassword(password, stored) {
  const [salt, hash] = stored?.split(':') ?? ['0'.repeat(32), '0'.repeat(128)];
  const calculated = await derive(password, salt, 64);
  return timingSafeEqual(calculated, Buffer.from(hash, 'hex')) && Boolean(stored);
}
