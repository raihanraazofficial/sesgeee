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

// One frame's pause lets the browser paint the first view in index.html before React takes over.
// As a transition React draws in short steps, so a tap or scroll never has to wait for the whole page.
const start = () => { const root = ReactDOM.createRoot(document.getElementById('root')); startTransition(() => root.render(<React.StrictMode><App /></React.StrictMode>)); };
const styles = document.getElementById('styles'); // only in the built site, see vite.config.js
const whenStyled = () => new Promise((resolve) => {
  if (!styles || styles.sheet) { if (styles) styles.media = 'all'; resolve(); return; }
  styles.addEventListener('load', resolve);
  styles.addEventListener('error', resolve);
});
whenStyled().then(() => { if (document.hidden) start(); else requestAnimationFrame(() => setTimeout(start, 0)); });
