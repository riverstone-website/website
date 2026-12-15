import * as vercelBlob from '@vercel/blob';

export function createVercelStore(token, sdk = vercelBlob) {
  async function getWithMetadata(key, { type, consistency, forUpdate = false } = {}) {
    const strong = consistency === 'strong';
    let version;
    if (forUpdate) {
      try {
        // Use the storage API's write validator. Read it before the bytes so a
        // concurrent write cannot pair an old snapshot with a newer validator.
        version = await sdk.head(key, { token });
      } catch (error) {
        if (error instanceof sdk.BlobNotFoundError) return null;
        throw error;
      }
      if (!version.etag) throw new Error('Vercel Blob did not return a database write validator.');
    }
    const result = await sdk.get(key, { access: 'private', token, useCache: !strong });
    if (!result?.stream) return null;
    const data = type === 'stream' ? result.stream : await new Response(result.stream).arrayBuffer();
    return { data, etag: version?.etag ?? result.blob.etag, metadata: { type: result.blob.contentType } };
  }

  return {
    getWithMetadata,
    async get(key, options) {
      return (await getWithMetadata(key, options))?.data ?? null;
    },
    async set(key, body, { onlyIfMatch, onlyIfNew, metadata } = {}) {
      try {
        const result = await sdk.put(key, body, {
          access: 'private', token, addRandomSuffix: false, allowOverwrite: !onlyIfNew,
          ...(onlyIfMatch ? { ifMatch: onlyIfMatch } : {}),
          ...(metadata?.type ? { contentType: metadata.type } : {}),
        });
        return { modified: true, etag: result.etag };
      } catch (error) {
        if (error instanceof sdk.BlobPreconditionFailedError ||
            (onlyIfNew && error instanceof sdk.BlobError && /already exists/i.test(error.message))) {
          return { modified: false };
        }
        throw error;
      }
    },
    delete(key) {
      return sdk.del(key, { token });
    },
  };
}
