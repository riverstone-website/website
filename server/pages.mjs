import fields from '../src/content/fields.json' with { type: 'json' };
export const adminPath = '/studio-admin';
export const paths = {
  '/': 'home', '/products': 'products', '/frp-planters': 'products', '/gallery': 'gallery',
  '/about': 'story', '/why-choose-us': 'story', '/about-fiberglass': 'materials',
  '/contact': 'contact', '/faqs': 'faq', '/privacy': 'privacy', '/terms': 'terms',
};
const defaultText = Object.fromEntries(fields.flatMap(group => Object.entries(group.text ?? {})
  .map(([key, field]) => [group.id + '.' + key, field.value])));

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

export function renderPage(indexHtml, content, path, origin = "https://www.riverstonegardendecor.com") {
  const admin = path === adminPath || path.startsWith(adminPath + '/');
  const page = paths[path];
  const hidden = page && content.hidden.includes(page);
  const scope = page && !hidden ? page : 'notFound';
  const text = content.text;
  const icons = content.images;
  const logo = icons['brand.logo']?.src || '/riverstone-mark.png';
  const favicon = icons['brand.favicon']?.src || logo;
  let html = indexHtml;
  if (!admin) html = html.replace('<script id="riverstone-content" type="application/json">null</script>',
    () => '<script id="riverstone-content" type="application/json">' + JSON.stringify(content).replaceAll('<', '\\u003c') + '</script>');
  const title = admin ? 'Riverstone Studio Admin' : text[scope + '.seoTitle'] || defaultText[scope + '.seoTitle'] || text['brand.title'];
  const description = text[scope + '.seoDescription'] || defaultText[scope + '.seoDescription'] || text['brand.description'];
  const keywords = text[scope + '.seoKeywords'] || defaultText[scope + '.seoKeywords'] || text['brand.keywords'];
  const share = icons[scope + '.shareImage']?.src || (scope === 'home' ? icons['home.hero.photo']?.src : undefined) || icons['brand.shareImage']?.src;
  function meta(name, value) {
    const tag = new RegExp('(<meta\\s+(?:name|property)="' + name + '"\\s+content=")[^"]*(")', 'i');
    html = html.replace(tag, (_, start, end) => start + escapeHtml(value) + end);
  }
  if (title !== undefined) {
    html = html.replace(/<title>.*?<\/title>/, () => '<title>' + escapeHtml(title) + '</title>');
    for (const name of ['title', 'og:title', 'twitter:title']) meta(name, title);
  }
  if (description !== undefined) for (const name of ['description', 'og:description', 'twitter:description']) meta(name, description);
  if (keywords !== undefined) meta('keywords', keywords);
  if (share) for (const name of ['og:image', 'twitter:image']) meta(name, new URL(share, origin).href);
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
  return {status, html, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': admin ? 'no-store' : 'no-cache',
    ...(admin || hidden || !page ? { 'X-Robots-Tag': 'noindex, nofollow' } : {}) } };
}

export function renderSitemap(template, site) {
  return template.replace(/<url>[\s\S]*?<\/url>/g, block => {
    const loc = block.match(/<loc>(.*?)<\/loc>/)?.[1];
    const page = loc && paths[new URL(loc).pathname.replace(/\/+$/, '') || '/'];
    return page && site.hidden.includes(page) ? '' : block;
  });
}

export function renderManifest(template, content) {
  const manifest = JSON.parse(template);
  manifest.name = content.text['brand.title'] ?? manifest.name;
  manifest.short_name = content.text['brand.name'] ?? manifest.short_name;
  const icon = content.images['brand.favicon']?.src || content.images['brand.logo']?.src;
  if (icon) manifest.icons = [{ src: icon, sizes: 'any' }];
  return manifest;
}
