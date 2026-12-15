import { readFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import { emptyContent } from './store.mjs';
import { apiFailure, apiResponse, createStudioApi, HttpError, publishedSite } from './api.mjs';
import { hostedMedia, stagedUploads, withDatabase } from './hosted-store.mjs';
import { renderManifest, renderPage, renderSitemap } from './pages.mjs';

const protection = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};
let assets;
let assetPaths;

function loadAssets() {
  if (!assets) {
    assets = JSON.parse(readFileSync('dist/riverstone-media.json', 'utf8'));
    assetPaths = new Set(assets.map(item => decodeURIComponent(item.src)));
  }
}

async function initializeOwner(db, commit, settings) {
  if (db.prepare('SELECT 1 FROM admins').get()) return;
  const username = settings.username?.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]{2,39}$/.test(username || '') ||
      !/^[a-f0-9]{32}:[a-f0-9]{128}$/.test(settings.passwordHash || '')) {
    throw new HttpError(503, 'The production owner account has not been set up.');
  }
  db.prepare("INSERT INTO admins (username, password, role) VALUES (?, ?, 'owner')").run(username, settings.passwordHash);
  await commit();
}

export async function handleStudio(request, { blobs, ip, username, passwordHash, url = new URL(request.url) }) {
  try {
    const route = url.pathname.replace(/\/+$/, '') || '/';
    const media = blobs && hostedMedia(blobs);
    const head = request.method === 'HEAD';

    if (route.startsWith('/media/')) {
      if (!head && request.method !== 'GET') return apiResponse(405, { message: 'Method not allowed.' });
      const id = route.slice('/media/'.length);
      const image = /^[a-f0-9-]{36}$/.test(id) && await media?.get(id);
      if (!image) return apiResponse(404, { message: 'Image not found.' });
      if (head) await image.data.cancel();
      return new Response(head ? null : image.data, { headers: {
        ...protection, 'Content-Type': image.metadata.type, 'Cache-Control': 'public, max-age=31536000, immutable',
        'Content-Security-Policy': "default-src 'none'; sandbox",
      } });
    }

    if (route.startsWith('/api/admin/') || route === '/api/site/content') {
      if (route === '/api/site/content' && request.method !== 'GET') return apiResponse(405, { message: 'Method not allowed.' });
      if (!blobs) {
        if (route === '/api/site/content') return apiResponse(200, emptyContent);
        return apiResponse(503, { message: 'Studio Admin is waiting for persistent storage to be connected.' });
      }
      return await withDatabase(blobs, async (db, commit) => {
        if (route === '/api/site/content') return apiResponse(200, publishedSite(db));
        const host = url.origin;
        if (request.method !== 'GET' && request.headers.get('origin') !== host) {
          throw new HttpError(403, 'The request must come from the admin portal.');
        }
        await initializeOwner(db, commit, { username, passwordHash });
        loadAssets();
        const input = Object.assign(request.body ? Readable.fromWeb(request.body) : Readable.from([]), {
          method: request.method, headers: Object.fromEntries(request.headers), socket: { remoteAddress: ip },
        });
        const api = createStudioApi({
          db, commit, origin: host, secure: url.protocol === 'https:', maxUploadSize: 3 * 1024 * 1024,
          hasBundledImage: src => {
            try { return assetPaths.has(decodeURIComponent(src)); }
            catch { return false; }
          },
          listBundled: () => assets,
          media, uploads: stagedUploads(blobs),
        });
        url.pathname = route;
        return await api(input, url);
      }, { readOnly: route === '/api/site/content' });
    }

    if (!head && request.method !== 'GET') return apiResponse(405, { message: 'Method not allowed.' });

    function publicPage(content) {
      if (route === '/sitemap.xml') {
        const sitemap = renderSitemap(readFileSync('dist/sitemap.xml', 'utf8'), content);
        return new Response(head ? null : sitemap, { headers: { 'Content-Type': 'application/xml', 'Cache-Control': 'no-cache' } });
      }
      if (route === '/site.webmanifest') {
        const manifest = renderManifest(readFileSync('dist/site.webmanifest', 'utf8'), content);
        return new Response(head ? null : JSON.stringify(manifest), { headers: { 'Content-Type': 'application/manifest+json', 'Cache-Control': 'no-cache' } });
      }
      const page = renderPage(readFileSync('dist/index.html', 'utf8'), content, route, url.origin);
      return new Response(head ? null : page.html, { status: page.status, headers: { ...protection, ...page.headers } });
    }
    return blobs ? await withDatabase(blobs, db => publicPage(publishedSite(db)), { readOnly: true }) : publicPage(emptyContent);
  } catch (error) {
    return apiFailure(error);
  }
}
