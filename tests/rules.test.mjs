// Run with the emulators up: npm run emulators, then npm run test:rules
import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';

const env = await initializeTestEnvironment({ projectId: 'demo-rules', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8085 } });
await env.withSecurityRulesDisabled(async (c) => {
  const db = c.firestore();
  await setDoc(doc(db, 'admins/boss'), { ok: true });
  await setDoc(doc(db, 'users/admin'), { password: 'x' });
  await setDoc(doc(db, 'people/a'), { name: 'A' });
  await setDoc(doc(db, 'news/pub'), { status: 'published' });
  await setDoc(doc(db, 'news/draft'), { status: 'draft' });
  await setDoc(doc(db, 'certificates/20301001-1'), { recipient_name: 'A' });
  await setDoc(doc(db, 'comments/c'), { name: 'a', text: 'b', note_id: 'n' });
});
const guest = env.unauthenticatedContext().firestore();
const user = env.authenticatedContext('someone').firestore(); // signed up, but not an admin
const admin = env.authenticatedContext('boss').firestore();
const comment = { note_id: 'n', name: 'Student', text: 'Hi', created_at: serverTimestamp(), updated_at: serverTimestamp() };

const tests = [
  ['guest reads people', assertSucceeds, () => getDocs(collection(guest, 'people'))],
  ['guest cannot edit people', assertFails, () => updateDoc(doc(guest, 'people/a'), { name: 'X' })],
  ['guest cannot delete people', assertFails, () => deleteDoc(doc(guest, 'people/a'))],
  ['non-admin account cannot edit', assertFails, () => updateDoc(doc(user, 'people/a'), { name: 'X' })],
  ['non-admin cannot make themselves admin', assertFails, () => setDoc(doc(user, 'admins/someone'), { ok: true })],
  ['admin edits people', assertSucceeds, () => updateDoc(doc(admin, 'people/a'), { name: 'B' })],
  ['guest cannot read old users collection', assertFails, () => getDoc(doc(guest, 'users/admin'))],
  ['admin cannot read old users collection', assertFails, () => getDoc(doc(admin, 'users/admin'))],
  ['guest lists published news', assertSucceeds, () => getDocs(query(collection(guest, 'news'), where('status', '==', 'published')))],
  ['guest cannot list all news', assertFails, () => getDocs(collection(guest, 'news'))],
  ['guest cannot open a draft', assertFails, () => getDoc(doc(guest, 'news/draft'))],
  ['admin lists drafts', assertSucceeds, () => getDocs(collection(admin, 'news'))],
  ['guest opens one certificate', assertSucceeds, () => getDoc(doc(guest, 'certificates/20301001-1'))],
  ['guest gets an empty answer for an unknown certificate', assertSucceeds, () => getDoc(doc(guest, 'certificates/99999999-1'))],
  ['guest cannot list certificates', assertFails, () => getDocs(collection(guest, 'certificates'))],
  ['guest cannot forge a certificate', assertFails, () => setDoc(doc(guest, 'certificates/1-1'), { recipient_name: 'Me' })],
  ['guest posts a comment', assertSucceeds, () => addDoc(collection(guest, 'comments'), comment)],
  ['guest cannot post a huge comment', assertFails, () => addDoc(collection(guest, 'comments'), { ...comment, text: 'x'.repeat(2001) })],
  ['guest cannot add extra comment fields', assertFails, () => addDoc(collection(guest, 'comments'), { ...comment, admin: true })],
  ['guest cannot delete comments', assertFails, () => deleteDoc(doc(guest, 'comments/c'))],
  ['guest cannot write settings', assertFails, () => setDoc(doc(guest, 'settings/site'), { a: 1 })],
  ['unknown collections are closed', assertFails, () => getDocs(collection(guest, 'anything'))],
];
let failed = 0;
for (const [name, check, run] of tests) {
  try { await check(run()); console.log('ok   ', name); } catch (e) { failed++; console.log('FAIL ', name, e.message); }
}
await env.cleanup();
console.log(`${tests.length - failed}/${tests.length} passed`);
process.exit(failed ? 1 : 0);
