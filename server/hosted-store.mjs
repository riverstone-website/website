import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { HttpError } from './api.mjs';
import { openDatabase } from './store.mjs';

const databaseKey = 'studio.sqlite';
const mediaKey = id => 'images/' + id;
const uploadKey = (owner, id, part) => `pending/${owner}/${id}/${part}`;

export function hostedMedia(blobs) {
  return {
    put: (id, bytes, type) => blobs.set(mediaKey(id), new Blob([bytes]), { metadata: { type } }),
    remove: id => blobs.delete(mediaKey(id)),
    get: id => blobs.getWithMetadata(mediaKey(id), { type: 'stream' }),
  };
}

export function stagedUploads(blobs) {
  return {
    put: (owner, id, part, bytes) => blobs.set(uploadKey(owner, id, part), new Blob([bytes])),
    async assemble(owner, id, count) {
      const parts = await Promise.all(Array.from({ length: count }, (_, part) =>
        blobs.get(uploadKey(owner, id, part), { type: 'arrayBuffer' })));
      if (parts.some(part => !part)) throw new HttpError(409, 'The image upload is incomplete. Please try again.');
      return Buffer.concat(parts.map(part => Buffer.from(part)));
    },
    async clear(owner, id, count) {
      await Promise.allSettled(Array.from({ length: count }, (_, part) => blobs.delete(uploadKey(owner, id, part))));
    },
  };
}

export async function withDatabase(blobs, run, { readOnly = false } = {}) {
  const saved = await blobs.getWithMetadata(databaseKey, {
    type: 'arrayBuffer', consistency: 'strong', forUpdate: !readOnly,
  });
  const directory = await mkdtemp(join(tmpdir(), 'riverstone-'));
  const filename = join(directory, databaseKey);
  let db;
  try {
    if (saved) await writeFile(filename, Buffer.from(saved.data), { mode: 0o600 });
    db = openDatabase(filename, { snapshot: true });
    const changes = db.prepare('SELECT total_changes() AS count');
    let committed = changes.get().count;
    let etag = saved?.etag;

    async function commit() {
      if (readOnly) throw new Error('Cannot commit a read-only studio snapshot.');
      const updated = changes.get().count;
      if (updated === committed) return;
      // Snapshot databases use a rollback journal, so committed writes are in the database file.
      const contents = new Blob([await readFile(filename)]);
      const result = await blobs.set(databaseKey, contents, etag ? { onlyIfMatch: etag } : { onlyIfNew: true });
      if (!result.modified) throw new HttpError(409, 'Another request changed the saved data. Reload and try again.');
      etag = result.etag;
      committed = updated;
    }

    return await run(db, commit);
  } finally {
    db?.close();
    await rm(directory, { recursive: true, force: true });
  }
}
