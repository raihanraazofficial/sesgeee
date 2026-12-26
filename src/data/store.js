import {
  addDoc, collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp,
  setDoc, updateDoc, where, writeBatch,
} from 'firebase/firestore';
import { auth, db, REST_BASE } from '../firebase';
import { DEFAULT_SETTINGS, GALLERY, HOME_SLIDES, RESEARCH_AREAS, STARTER_NOTES } from './defaults';
import { newsQuery, readNews } from './newsQuery';

const COLLECTIONS = { researchAreas: 'research_areas', photoGallery: 'photo_gallery', homeSlides: 'home_slides' };
const BUILT_IN = { notes: STARTER_NOTES, researchAreas: RESEARCH_AREAS, photoGallery: GALLERY, homeSlides: HOME_SLIDES };
const nameOf = (type) => COLLECTIONS[type] || type;

const TIMEOUT = 20000;
const withTimeout = (promise, message) => {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message)), TIMEOUT); }),
  ]).finally(() => clearTimeout(timer));
};
const reading = (p) => withTimeout(p, 'The database is taking too long to answer.');
const writing = (p) => withTimeout(p, 'No answer from the database. Check your connection, then reload to see whether the change was saved.');

const plain = (value) => (value?.toDate ? value.toDate().toISOString() : value);
const fromDoc = (snapshot) => ({
  ...Object.fromEntries(Object.entries(snapshot.data()).map(([k, v]) => [k, plain(v)])),
  id: snapshot.id, // always the real document id, never a stale copy stored in the data
});

async function listNews(includeDrafts) {
  const token = includeDrafts ? await auth.currentUser?.getIdToken() : null;
  return readNews(await fetch(`${REST_BASE}:runQuery`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: newsQuery(includeDrafts),
  }));
}

async function readSettings() {
  const snapshot = await reading(getDocs(collection(db, 'settings')));
  return { ...DEFAULT_SETTINGS, ...(snapshot.docs[0] ? fromDoc(snapshot.docs[0]) : {}) };
}

// The database holds only a 121 x 128 px copy of this photo. A sharp one ships with the site and is used
// until someone sets another photo in the admin panel. Saving the person there stores the new address.
const SHARPER = { 'rahat-bin-razzak': '/people/rahat-bin-razzak.webp' };
const sharpen = (p) => (SHARPER[p.id] && p.image?.startsWith('data:') && p.image.length < 12_000 ? { ...p, image: SHARPER[p.id] } : p);

async function list(type, includeDrafts) {
  const ref = collection(db, nameOf(type));
  const draftsHidden = type === 'notes' && !includeDrafts;
  const snapshot = await reading(getDocs(draftsHidden ? query(ref, where('status', '==', 'published')) : ref));
  if (!snapshot.empty || !BUILT_IN[type]) {
    const items = snapshot.docs.map(fromDoc);
    return type === 'people' ? items.map(sharpen) : items;
  }
  return (await readSettings())[`${type}_seeded`] ? [] : BUILT_IN[type];
}

/** Copies built-in content into the database before the first edit, so changing one item never drops the others. */
async function ensureSeeded(type) {
  if (!BUILT_IN[type]) return;
  const settings = await readSettings();
  if (settings[`${type}_seeded`]) return;
  const existing = await reading(getDocs(collection(db, nameOf(type))));
  const batch = writeBatch(db);
  if (existing.empty) {
    BUILT_IN[type].forEach(({ id, ...item }) => {
      batch.set(doc(db, nameOf(type), id), { ...item, created_at: serverTimestamp(), updated_at: serverTimestamp() });
    });
  }
  batch.set(doc(db, 'settings', settings.id || 'site'), { [`${type}_seeded`]: true }, { merge: true });
  await writing(batch.commit());
}

export const read = async (type, { includeDrafts = false } = {}) => {
  if (type === 'news') return reading(listNews(includeDrafts));
  if (type === 'settings') return readSettings();
  return list(type, includeDrafts);
};

const clean = (data) => {
  const { id, created_at, updated_at, ...rest } = data;
  return Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined));
};

const checkSize = (data) => {
  const bytes = new Blob([JSON.stringify(data)]).size;
  if (bytes > 1_000_000) {
    throw new Error(`This is ${(bytes / 1_048_576).toFixed(1)} MB and the limit is 1 MB. Pasted photos are the usual cause: remove them and use the image button with a link instead.`);
  }
};

const explain = (error) => (error.code === 'permission-denied'
  ? new Error('The database refused this change. Sign in again with an admin account.')
  : error);

export async function fetchItem(type, id) {
  try {
    const snapshot = await reading(getDoc(doc(db, nameOf(type), id)));
    if (snapshot.exists()) return fromDoc(snapshot);
  } catch (error) {
    // The rules answer "denied" for drafts and for news or notes that do not exist.
    if (error.code !== 'permission-denied') throw error;
  }
  return null;
}

export async function createItem(type, values, id) {
  const item = { ...clean(values), created_at: serverTimestamp(), updated_at: serverTimestamp() };
  checkSize(item);
  try {
    await ensureSeeded(type);
    if (id) {
      const ref = doc(db, nameOf(type), id);
      if ((await reading(getDoc(ref))).exists()) throw new Error(`"${id}" already exists.`);
      await writing(setDoc(ref, item));
      return id;
    }
    return (await writing(addDoc(collection(db, nameOf(type)), item))).id;
  } catch (error) { throw explain(error); }
}

export async function updateItem(type, id, values) {
  const item = { ...clean(values), updated_at: serverTimestamp() };
  checkSize(item);
  try {
    await ensureSeeded(type);
    await writing(updateDoc(doc(db, nameOf(type), id), item));
  } catch (error) { throw explain(error); }
}

export async function deleteItem(type, id) {
  try {
    await ensureSeeded(type);
    await writing(deleteDoc(doc(db, nameOf(type), id)));
  } catch (error) { throw explain(error); }
}

/** Saves many documents, 400 at a time. `items` is [{ id, values }]. */
export async function createMany(type, items) {
  try {
    for (let i = 0; i < items.length; i += 400) {
      const batch = writeBatch(db);
      items.slice(i, i + 400).forEach(({ id, values }) => {
        batch.set(doc(db, nameOf(type), id), { ...clean(values), created_at: serverTimestamp(), updated_at: serverTimestamp() });
      });
      await writing(batch.commit());
    }
  } catch (error) { throw explain(error); }
}

export async function saveSettings(values) {
  try {
    const current = await readSettings();
    await writing(setDoc(doc(db, 'settings', current.id || 'site'), { ...clean(values), updated_at: serverTimestamp() }, { merge: true }));
  } catch (error) { throw explain(error); }
}

export async function exportAll() {
  const names = ['people', 'publications', 'projects', 'achievements', 'news', 'notes', 'comments', 'certificates', 'settings', 'research_areas', 'photo_gallery', 'home_slides'];
  const entries = await Promise.all(names.map(async (name) => [name, (await getDocs(collection(db, name))).docs.map(fromDoc)]));
  return { exported_at: new Date().toISOString(), collections: Object.fromEntries(entries) };
}
