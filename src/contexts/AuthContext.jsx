import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  browserSessionPersistence, onAuthStateChanged, sendPasswordResetEmail,
  setPersistence, signInWithEmailAndPassword, signOut, updatePassword,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { persistently } from '@/lib/retry';
import { auth, db } from '../firebase';

const AuthContext = createContext(null);

const MESSAGES = {
  'auth/invalid-credential': 'That email and password do not match.',
  'auth/wrong-password': 'That email and password do not match.',
  'auth/user-not-found': 'That email and password do not match.',
  'auth/invalid-email': 'Enter a full email address, for example name@bracu.ac.bd.',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes, then try again.',
  'auth/network-request-failed': 'No connection to the login service. Check your internet and try again.',
  'auth/weak-password': 'Choose a longer password.',
  'auth/user-disabled': 'This account has been disabled.',
};

const isAdmin = (user) => persistently(async () => (await getDoc(doc(db, 'admins', user.uid))).exists());

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const signingIn = useRef(false);

  useEffect(() => onAuthStateChanged(auth, async (next) => {
    if (signingIn.current) return; // login() below decides
    try {
      setUser(next && (await isAdmin(next)) ? next : null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }), []);

  const value = useMemo(() => ({
    user,
    loading,
    isAuthenticated: Boolean(user),
    async login(email, password) {
      signingIn.current = true;
      try {
        await setPersistence(auth, browserSessionPersistence); // signed out when the tab closes
        const { user: signedIn } = await signInWithEmailAndPassword(auth, email.trim(), password);
        let allowed = false;
        try { allowed = await isAdmin(signedIn); } catch (error) {
          if (error.code !== 'permission-denied') {
            await signOut(auth);
            return { success: false, error: 'Your password is right, but the database is not answering at the moment. Please try again in a few minutes.' };
          }
        }
        if (!allowed) {
          await signOut(auth);
          return { success: false, error: `This account is not an admin yet. In Firestore, add a document to "admins" with the ID ${signedIn.uid}` };
        }
        setUser(signedIn);
        return { success: true };
      } catch (error) {
        return { success: false, error: MESSAGES[error.code] || 'Could not sign in. Please try again.' };
      } finally {
        signingIn.current = false;
        setLoading(false);
      }
    },
    async resetPassword(email) {
      try {
        await sendPasswordResetEmail(auth, email.trim());
        return { success: true };
      } catch (error) {
        return { success: false, error: MESSAGES[error.code] || 'Could not send the reset email.' };
      }
    },
    /** Signs in with the current password and replaces it. Works for accounts whose mailbox cannot be opened. */
    async changePassword(email, current, next) {
      signingIn.current = true;
      try {
        await setPersistence(auth, browserSessionPersistence);
        const { user: signedIn } = await signInWithEmailAndPassword(auth, email.trim(), current);
        await updatePassword(signedIn, next);
        if (!(await isAdmin(signedIn))) { await signOut(auth); return { success: false, error: 'The password was changed, but this account is not an admin.' }; }
        setUser(signedIn);
        return { success: true };
      } catch (error) {
        return { success: false, error: ['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found'].includes(error.code) ? 'The email or current password is not right.' : MESSAGES[error.code] || 'The password could not be changed. Please try again.' };
      } finally {
        signingIn.current = false;
        setLoading(false);
      }
    },
    async logout() {
      await signOut(auth);
      setUser(null);
    },
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
