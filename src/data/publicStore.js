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

export async function read(type) {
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
  const response = await fetch(`${REST_BASE}:batchGet`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout?.(20000),
    body: JSON.stringify({ documents: ids.map((id) => `${root}/${nameOf(type)}/${id}`) }),
  });
  if (response.status === 403) return []; // the rules answer "denied" for drafts
  if (!response.ok) throw new Error(`The item could not be loaded (${response.status})`);
  return (await response.json()).filter((row) => row.found).map(({ found }) => ({ ...decodeFields(found.fields), id: found.name.split('/').pop() }));
}

export const fetchItem = async (type, id) => (await fetchItems(type, [id]))[0] || null;
