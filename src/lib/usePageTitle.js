import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { fullTitle, PAGES, summary, trail } from '@/data/seo';

const setMeta = (key, value) => {
  const attribute = key.startsWith('og:') ? 'property' : 'name';
  let el = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!value) { el?.remove(); return; }
  if (!el) { el = document.createElement('meta'); el.setAttribute(attribute, key); document.head.append(el); }
  el.content = value;
};

/** Sets the tab title and everything search engines read: description, canonical address, preview and structured data. */
export default function usePageTitle(title, { description, image, data, hidden, type = 'website' } = {}) {
  const { pathname } = useLocation();
  const json = data ? JSON.stringify(data) : '';
  useEffect(() => {
    const page = PAGES[pathname];
    const heading = fullTitle(title || page?.title);
    const text = summary(description || page?.description || PAGES['/'].description);
    const url = window.location.origin + pathname;
    document.title = heading;
    setMeta('description', text);
    setMeta('robots', hidden ? 'noindex' : '');
    setMeta('og:title', heading);
    setMeta('og:description', text);
    setMeta('og:url', url);
    setMeta('og:type', type);
    setMeta('og:image', image && !image.startsWith('data:') ? new URL(image, window.location.origin).href : `${window.location.origin}/og.jpg`);
    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.append(canonical); }
    canonical.href = url;
    const path = !hidden && trail(pathname, title, window.location.origin);
    [['page-trail', path && title ? JSON.stringify(path) : ''], ['page-data', json]].forEach(([id, value]) => {
      document.getElementById(id)?.remove();
      if (value) document.head.append(Object.assign(document.createElement('script'), { type: 'application/ld+json', id, textContent: value }));
    });
  }, [title, description, image, json, hidden, type, pathname]);
}
