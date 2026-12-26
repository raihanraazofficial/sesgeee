import { initializeApp } from 'firebase/app';
import { browserLocalPersistence, browserSessionPersistence, connectAuthEmulator, initializeAuth } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { config, REST_BASE, USE_EMULATOR } from './firebaseConfig';

export { REST_BASE, USE_EMULATOR };

const app = initializeApp(config);
// Email sign-in only. getAuth() would also download Google's pop-up sign-in code for every visitor.
export const auth = initializeAuth(app, { persistence: [browserSessionPersistence, browserLocalPersistence] });
export const db = getFirestore(app);

if (USE_EMULATOR) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8085);
}
