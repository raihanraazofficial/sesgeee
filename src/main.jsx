import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/public-sans';
import './index.css';
import App from './App';

// One frame's pause lets the browser paint the first view in index.html before React takes over.
const start = () => ReactDOM.createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
const styles = document.getElementById('styles'); // only in the built site, see vite.config.js
const whenStyled = () => new Promise((resolve) => {
  if (!styles || styles.sheet) { if (styles) styles.media = 'all'; resolve(); return; }
  styles.addEventListener('load', resolve);
  styles.addEventListener('error', resolve);
});
whenStyled().then(() => { if (document.hidden) start(); else requestAnimationFrame(() => setTimeout(start, 0)); });
