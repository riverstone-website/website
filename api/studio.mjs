import { handleStudio } from '../server/hosted-site.mjs';
import { createVercelStore } from '../server/vercel-store.mjs';

export const config = { useWebApi: true, supportsResponseStreaming: true };

export function createVercelHandler(store, { username, passwordHash } = {}) {
  return async request => {
    const url = new URL(request.url);
    const route = url.searchParams.get('__studio_path');
    if (url.pathname === '/api/studio' && route?.startsWith('/')) url.pathname = route;
    url.pathname = url.pathname.replace(/\/index\.html$/, '/');
    url.searchParams.delete('__studio_path');
    const ip = request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim();
    return handleStudio(request, { url, blobs: store, ip, username, passwordHash });
  };
}

export default {
  fetch(request) {
    const token = process.env.BLOB_READ_WRITE_TOKEN;
    const store = token || process.env.BLOB_STORE_ID ? createVercelStore(token) : null;
    const handler = createVercelHandler(store, {
      username: process.env.RIVERSTONE_OWNER_USERNAME,
      passwordHash: process.env.RIVERSTONE_OWNER_PASSWORD_HASH,
    });
    return handler(request);
  },
};
