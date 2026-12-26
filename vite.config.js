import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// index.html carries the styles of its own first view, so the main stylesheet need not hold up that view.
// src/main.jsx waits for it before React starts.
const stylesheetInBackground = {
  name: 'stylesheet-in-background',
  enforce: 'post',
  apply: 'build',
  transformIndexHtml: (html) => html.replace(/<link rel="stylesheet"([^>]*)>/, `<link rel="stylesheet" id="styles" media="print" onload="this.media='all'"$1>`),
};

export default defineConfig({
  plugins: [react(), stylesheetInBackground],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          firebase: ['firebase/app', 'firebase/firestore', 'firebase/auth'],
          react: ['react', 'react-dom', 'react-router-dom'],
        },
      },
    },
  },
});
