import { getDeployStore, getStore } from '@netlify/blobs';
import { handleStudio } from '../../server/hosted-site.mjs';

export { handleStudio } from '../../server/hosted-site.mjs';

export const config = {
  path: [
    '/api/admin/*', '/api/site/content', '/media/:id', '/studio-admin',
    '/', '/products', '/frp-planters', '/gallery', '/about', '/why-choose-us',
    '/about-fiberglass', '/contact', '/faqs', '/privacy', '/terms', '/site.webmanifest', '/sitemap.xml',
  ],
};

export default function studio(request, context) {
  const options = { name: 'riverstone-studio', consistency: 'strong' };
  const blobs = context.deploy.context === 'production' ? getStore(options) : getDeployStore(options);
  return handleStudio(request, {
    blobs, ip: context.ip,
    username: process.env.RIVERSTONE_OWNER_USERNAME, passwordHash: process.env.RIVERSTONE_OWNER_PASSWORD_HASH,
  });
}
