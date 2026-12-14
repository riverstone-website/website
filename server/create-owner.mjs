import { hashPassword, openStore } from './store.mjs';

const hashOnly = process.argv[2] === '--hash';
const username = process.argv[2]?.trim().toLowerCase();
if (!hashOnly && !/^[a-z0-9][a-z0-9._-]{2,39}$/.test(username || '')) {
  console.error('Usage: npm run admin:init -- username (or --hash for hosted setup)');
  process.exit(1);
}

async function readPassword() {
  if (process.env.RIVERSTONE_ADMIN_PASSWORD) return process.env.RIVERSTONE_ADMIN_PASSWORD;
  const input = process.stdin;
  if (input.isTTY) {
    process.stderr.write('Owner password (input is hidden): ');
    input.setRawMode(true);
    input.setEncoding('utf8');
    return new Promise((resolve, reject) => {
      let secret = '';
      function consume(chunk) {
        for (const char of chunk) {
          if (char === '\r' || char === '\n' || char === '\u0003') {
            input.off('data', consume);
            input.setRawMode(false);
            input.pause();
            process.stderr.write('\n');
            if (char === '\u0003') reject(new Error('Setup cancelled'));
            else resolve(secret);
            return;
          }
          if (char === '\u007f' || char === '\b') secret = secret.slice(0, -1);
          else if (char >= ' ') secret += char;
        }
      }
      input.on('data', consume);
    });
  }
  let secret = '';
  for await (const chunk of input) {
    secret += chunk;
    if (secret.length > 260 || secret.includes('\n')) break;
  }
  return secret.replace(/\r?\n$/, '');
}

const db = hashOnly ? null : openStore();
if (db?.prepare('SELECT 1 FROM admins').get()) {
  console.error('An account already exists. Sign in to manage admins.');
  process.exit(1);
}

const password = await readPassword();
if (password.length < 12 || password.length > 256) {
  console.error('Use a password between 12 and 256 characters.');
  process.exit(1);
}
const hash = await hashPassword(password);
if (hashOnly) {
  console.log(hash);
  process.exit(0);
}
const result = db.prepare("INSERT INTO admins (username, password, role) SELECT ?, ?, 'owner' WHERE NOT EXISTS (SELECT 1 FROM admins)")
  .run(username, hash);
if (!result.changes) {
  console.error('An account already exists.');
  process.exit(1);
}
console.log(`Owner account created for ${username}.`);
db.close();
