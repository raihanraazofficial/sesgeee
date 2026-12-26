import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { onFirstUse } from './firstUse';

const ID = 'G-DT31MZ5G0Q';
const ON = import.meta.env.PROD && import.meta.env.VITE_USE_EMULATOR !== '1';

/** A BRACU ID in the address is personal, so Google only learns that someone verified a certificate. */
const safePath = (path) => path.replace(/^\/verify\/.+/, '/verify/result');
const safeReferrer = () => {
  if (!document.referrer.startsWith(window.location.origin)) return document.referrer;
  return window.location.origin + safePath(new URL(document.referrer).pathname);
};

function gtag() { window.dataLayer.push(arguments); } // eslint-disable-line prefer-rest-params

let begun = false;
const begin = () => {
  if (begun) return;
  begun = true;
  document.head.append(Object.assign(document.createElement('script'), { async: true, src: `https://www.googletagmanager.com/gtag/js?id=${ID}` }));
};

let last = null; // the page counted most recently
const count = (pathname) => {
  if (last?.pathname === pathname) return;
  const url = window.location.origin + safePath(pathname);
  if (!last) {
    window.dataLayer = window.dataLayer || [];
    gtag('js', new Date());
    gtag('set', { page_location: url, page_referrer: safeReferrer() });
    gtag('config', ID, { send_page_view: false });
  }
  const page = { page_location: url, page_referrer: last ? last.url : safeReferrer(), page_title: document.title };
  gtag('set', page); // scrolls and time on page are reported under the same address
  gtag('event', 'page_view', page);
  last = { pathname, url };
};

/** Counts each public page once. Google's script waits until the page itself has loaded. */
export default function usePageViews() {
  const { pathname } = useLocation();
  const admin = pathname.startsWith('/admin');
  useEffect(() => {
    if (!ON) return undefined;
    window[`ga-disable-${ID}`] = admin; // work in the admin panel is not a visit
    if (admin) return undefined;
    const timer = setTimeout(() => count(pathname), 1000); // by then the page has set its title
    return () => clearTimeout(timer);
  }, [pathname, admin]);
  useEffect(() => {
    if (!ON || admin) return undefined;
    let timer;
    // Google's script is large, so it comes with the visitor's first movement, or after 8 seconds. The visit was already noted at its real time.
    let stop = () => {};
    const now = () => { clearTimeout(timer); timer = setTimeout(begin, 1200); };
    const soon = () => { timer = setTimeout(begin, 8000); stop = onFirstUse(now); };
    if (document.readyState === 'complete') soon(); else window.addEventListener('load', soon, { once: true });
    return () => { stop(); clearTimeout(timer); window.removeEventListener('load', soon); };
  }, [admin]);
}
