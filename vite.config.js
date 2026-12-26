import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { newsQuery } from './src/data/newsQuery.js';

// index.html carries the styles of its own first view, so the main stylesheet need not hold up that view.
// src/main.jsx waits for it before React starts.
const stylesheetInBackground = {
  name: 'stylesheet-in-background',
  enforce: 'post',
  apply: 'build',
  transformIndexHtml: (html) => html.replace(/<link rel="stylesheet"([^>]*)>/, `<link rel="stylesheet" id="styles" media="print" onload="this.media='all'"$1>`),
};

// Asks for the news list together with the page, instead of after all the scripts have arrived.
const earlyNews = {
  name: 'early-news',
  apply: 'build',
  transformIndexHtml(html) {
    if (process.env.VITE_USE_EMULATOR === '1') return html;
    const project = process.env.VITE_FIREBASE_PROJECT_ID || 'sesgrg-website';
    const url = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents:runQuery`;
    return html.replace('</head>', `  <script>if (/^\\/($|news|events|upcoming-events)/.test(location.pathname)) window.earlyNews = fetch(${JSON.stringify(url)}, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: ${JSON.stringify(newsQuery(false))} }).catch(function () {});</script>\n  </head>`);
  },
};

// Tells the page where the 3D engine is, so that Backdrop.jsx can download it ahead of time without running it.
const engineAddress = {
  name: 'engine-address',
  enforce: 'post',
  apply: 'build',
  transformIndexHtml(html, { bundle }) {
    const engine = Object.values(bundle || {}).find((file) => file.type === 'chunk' && file.name === 'World');
    return engine ? html.replace('</head>', `  <script>window.engineAddress = '/${engine.fileName}';</script>\n  </head>`) : html;
  },
};

export default defineConfig({
  plugins: [react(), stylesheetInBackground, earlyNews, engineAddress],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          tslib: ['tslib'], // also used by the dropdowns; kept out of the Firebase file, or every page with a dropdown would download Firebase
          firebase: ['firebase/app', 'firebase/firestore', 'firebase/auth'],
          react: ['react', 'react-dom', 'react-router-dom'],
        },
      },
    },
  },
});
