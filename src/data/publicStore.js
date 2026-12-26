// What visitors read, straight from the database's web address. The Firebase code (about 400 KB) is only
// needed to sign in and to write, so public pages never download it. The same security rules apply.
import { REST_BASE } from '../firebaseConfig';
import { BUILT_IN, nameOf } from './collections';
import { DEFAULT_SETTINGS } from './defaults';
import { decodeFields, hasLightList, lightQuery, newsQuery, readNews, readRows } from './newsQuery';

const query = (body) => fetch(`${REST_BASE}:runQuery`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, signal: AbortSignal.timeout?.(20000) });
const everything = (type) => JSON.stringify({ structuredQuery: {
  from: [{ collectionId: nameOf(type) }],
  // Drafts are hidden by the rules, so asking for them would refuse the whole list.
  ...(type === 'notes' && { where: { fieldFilter: { field: { fieldPath: 'status' }, op: 'EQUAL', value: { stringValue: 'published' } } } }),
} });

const readSettings = async () => ({ ...DEFAULT_SETTINGS, ...(await readRows(await query(everything('settings'))))[0] });

// Every deploy also saves a copy of the public content in /data (scripts/seo.mjs). It is shown when the database
// does not answer, for example after the free daily limit has been used up, so visitors never meet an empty site.
const saved = async (path) => {
  const response = await fetch(`/data/${path}.json`, { signal: AbortSignal.timeout?.(20000) });
  if (!response.ok) throw new Error(`No saved copy (${response.status})`);
  return response.json();
};
async function readSaved(type) {
  const items = await saved(nameOf(type));
  if (type === 'settings') return { ...DEFAULT_SETTINGS, ...items[0] };
  if (items.length || !BUILT_IN[type]) return items;
  return (await saved('settings'))[0]?.[`${type}_seeded`] ? [] : BUILT_IN[type];
}
// Remembers which answers are only copies, so that the caller knows to go on asking the database.
const copies = new WeakSet();
export const isCopy = (answer) => Boolean(answer) && copies.has(answer);
const orSaved = async (live, copy) => {
  try { return await live(); } catch (error) {
    const found = await copy().catch(() => { throw error; });
    const answer = Array.isArray(found) ? [...found] : { ...found };
    copies.add(answer);
    return answer;
  }
};

export const read = (type) => orSaved(() => readLive(type), () => readSaved(type));

export async function readLive(type) {
  if (type === 'news') return readNews(await query(newsQuery(false)));
  if (hasLightList(type)) return readRows(await query(lightQuery(type)));
  if (type === 'settings') return readSettings();
  const items = await readRows(await query(everything(type)));
  if (items.length || !BUILT_IN[type]) return items;
  return (await readSettings())[`${type}_seeded`] ? [] : BUILT_IN[type];
}

/** The items that exist, in one request. */
export async function fetchItems(type, ids) {
  const root = REST_BASE.slice(REST_BASE.indexOf('projects/'));
  // The page of an article has already asked for it (scripts/seo.mjs).
  const early = window.story?.answer && window.story.type === type && ids.length === 1 && ids[0] === window.story.item.id ? window.story.answer : null;
  if (early) window.story.answer = null;
  const response = (await early) || await fetch(`${REST_BASE}:batchGet`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout?.(20000),
    body: JSON.stringify({ documents: ids.map((id) => `${root}/${nameOf(type)}/${id}`) }),
  });
  if (response.status === 403) return []; // the rules answer "denied" for drafts
  if (!response.ok) throw new Error(`The item could not be loaded (${response.status})`);
  return (await response.json()).filter((row) => row.found).map(({ found }) => ({ ...decodeFields(found.fields), id: found.name.split('/').pop() }));
}

export const fetchLive = async (type, id) => (await fetchItems(type, [id]))[0] || null;
export const fetchItem = (type, id) => orSaved(() => fetchLive(type, id), () => saved(`${nameOf(type)}/${id}`));
