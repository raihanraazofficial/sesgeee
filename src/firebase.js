import { initializeApp } from 'firebase/app';
import { browserLocalPersistence, browserSessionPersistence, connectAuthEmulator, initializeAuth } from 'firebase/auth';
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
// Email sign-in only. getAuth() would also download Google's pop-up sign-in code for every visitor.
export const auth = initializeAuth(app, { persistence: [browserSessionPersistence, browserLocalPersistence] });
export const db = getFirestore(app);

if (USE_EMULATOR) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8085);
} else {
  // Analytics throws where cookies or IndexedDB are blocked. It must never stop the site loading.
  // It also waits for the visitor's first action (or 25 seconds), so it never competes with the page itself.
  let begun = false;
  const begin = () => {
    if (begun) return;
    begun = true;
    import('firebase/analytics')
      .then(async ({ getAnalytics, isSupported }) => { if (await isSupported()) getAnalytics(app); })
      .catch(() => {});
  };
  ['pointerdown', 'scroll', 'keydown'].forEach((e) => window.addEventListener(e, () => setTimeout(begin, 2000), { once: true, passive: true }));
  setTimeout(begin, 25000);
}

export const REST_BASE = `${USE_EMULATOR ? 'http://127.0.0.1:8085' : 'https://firestore.googleapis.com'}/v1/projects/${config.projectId}/databases/(default)/documents`;
