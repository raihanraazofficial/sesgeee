import React, { startTransition } from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/public-sans';
import './index.css';
import App from './App';

// A tab left open during an update asks for files that no longer exist. Load the new version, once.
window.addEventListener('vite:preloadError', (event) => {
  const last = Number(sessionStorage.getItem('reloaded-at') || 0);
  if (Date.now() - last < 60_000) return;
  event.preventDefault();
  sessionStorage.setItem('reloaded-at', Date.now());
  window.location.reload();
});

// As a transition React draws in short steps, so a tap or scroll never has to wait for the whole page.
const start = () => { const root = ReactDOM.createRoot(document.getElementById('root')); startTransition(() => root.render(<React.StrictMode><App /></React.StrictMode>)); };
const styles = document.getElementById('styles'); // only in the built site, see vite.config.js
const whenStyled = () => new Promise((resolve) => {
  if (!styles || styles.sheet) { if (styles) styles.media = 'all'; resolve(); return; }
  styles.addEventListener('load', resolve);
  styles.addEventListener('error', resolve);
});
/** Resolves when the first view of index.html has really reached the screen. On a busy phone that takes longer than one frame. */
const whenShown = () => new Promise((resolve) => {
  if (document.hidden) { resolve(); return; }
  setTimeout(resolve, 700); // never longer than this
  try {
    new PerformanceObserver((list, observer) => {
      if (!list.getEntriesByName('first-contentful-paint').length) return;
      observer.disconnect();
      requestAnimationFrame(() => setTimeout(resolve, 0));
    }).observe({ type: 'paint', buffered: true });
  } catch { requestAnimationFrame(() => setTimeout(resolve, 0)); }
});
Promise.all([whenStyled(), whenShown()]).then(start);
