import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';

const env = import.meta.env;
export const USE_EMULATOR = env.VITE_USE_EMULATOR === '1';

const config = {
  apiKey: env.VITE_FIREBASE_API_KEY || 'AIzaSyAW4GNtIBtQuT-M8TYyoh_4S6HfZkI0m3s',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'sesgrg-website.firebaseapp.com',
  projectId: USE_EMULATOR ? 'demo-sesg' : env.VITE_FIREBASE_PROJECT_ID || 'sesgrg-website',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || 'sesgrg-website.firebasestorage.app',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '665472144837',
  appId: env.VITE_FIREBASE_APP_ID || '1:665472144837:web:f3432c1363adfaccde27ac',
  measurementId: 'G-DT31MZ5G0Q',
};

const app = initializeApp(config);
export const auth = getAuth(app);
export const db = getFirestore(app);

if (USE_EMULATOR) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8085);
} else {
  // Analytics throws where cookies or IndexedDB are blocked. It must never stop the site loading.
  import('firebase/analytics')
    .then(async ({ getAnalytics, isSupported }) => { if (await isSupported()) getAnalytics(app); })
    .catch(() => {});
}

export const REST_BASE = `${USE_EMULATOR ? 'http://127.0.0.1:8085' : 'https://firestore.googleapis.com'}/v1/projects/${config.projectId}/databases/(default)/documents`;
