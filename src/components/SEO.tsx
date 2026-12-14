import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { pageIds, useSite } from '@/content/store';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  ogImage?: string;
  canonicalUrl?: string;
}

const SEO = ({
  title: pageTitle,
  description: pageDescription,
  keywords: pageKeywords,
  ogImage: pageImage,
  canonicalUrl = "https://www.riverstonegardendecor.com/"
}: SEOProps) => {
  const { text, photo, visible } = useSite();
  const { pathname } = useLocation();
  const route = pageIds[pathname.replace(/\/+$/, '') || '/'];
  const page = route && visible(route) ? route : 'notFound';
  const title = text(page, 'seoTitle') || pageTitle || text('brand', 'title');
  const description = text(page, 'seoDescription') || pageDescription || text('brand', 'description');
  const keywords = text(page, 'seoKeywords') || pageKeywords || text('brand', 'keywords');
  const ogImage = new URL(photo(page, 'shareImage').src || pageImage || photo('brand', 'shareImage').src, canonicalUrl).href;
  const favicon = photo('brand', 'favicon').src || photo('brand', 'logo').src || '/riverstone-mark.png';
  useEffect(() => {
    // Update document title
    document.title = title;

    // Update or create meta tags
    const updateMetaTag = (name: string, content: string, property?: boolean) => {
      const attribute = property ? 'property' : 'name';
      let element = document.querySelector(`meta[${attribute}="${name}"]`);

      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attribute, name);
        document.head.appendChild(element);
      }

      element.setAttribute('content', content);
    };

    // Primary meta tags
    updateMetaTag('description', description);
    updateMetaTag('keywords', keywords);
    updateMetaTag('title', title);

    // Open Graph tags
    updateMetaTag('og:title', title, true);
    updateMetaTag('og:description', description, true);
    updateMetaTag('og:image', ogImage, true);
    updateMetaTag('og:url', canonicalUrl, true);

    // Twitter tags
    updateMetaTag('twitter:title', title);
    updateMetaTag('twitter:description', description);
    updateMetaTag('twitter:image', ogImage);
    updateMetaTag('twitter:url', canonicalUrl);

    // Canonical URL
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);
    document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]').forEach(element => {
      element.removeAttribute('type');
      element.setAttribute('href', favicon);
    });
    const robots = document.querySelector('meta[name="robots"]');
    if (page === 'notFound') updateMetaTag('robots', 'noindex, nofollow');
    else if (robots?.getAttribute('content') === 'noindex, nofollow') robots.remove();
  }, [title, description, keywords, ogImage, canonicalUrl, favicon, page]);

  return null;
};

export default SEO;
