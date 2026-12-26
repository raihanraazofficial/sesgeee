// Project settings on their own, so that pages which only read can use them without the Firebase code.
const env = import.meta.env;
export const USE_EMULATOR = env.VITE_USE_EMULATOR === '1';

export const config = {
  apiKey: env.VITE_FIREBASE_API_KEY || 'AIzaSyAW4GNtIBtQuT-M8TYyoh_4S6HfZkI0m3s',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'sesgrg-website.firebaseapp.com',
  projectId: USE_EMULATOR ? 'demo-sesg' : env.VITE_FIREBASE_PROJECT_ID || 'sesgrg-website',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || 'sesgrg-website.firebasestorage.app',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '665472144837',
  appId: env.VITE_FIREBASE_APP_ID || '1:665472144837:web:f3432c1363adfaccde27ac',
};

export const REST_BASE = `${USE_EMULATOR ? 'http://127.0.0.1:8085' : 'https://firestore.googleapis.com'}/v1/projects/${config.projectId}/databases/(default)/documents`;
