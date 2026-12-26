// News bodies hold pasted photos and reach almost 1 MB each, so lists ask for these fields only.
// Shared by the page (src/data/store.js) and the early request that vite.config.js adds to index.html.
const FIELDS = [
  'title', 'excerpt', 'author', 'published_date', 'category', 'is_featured', 'image',
  'image_alt', 'tags', 'status', 'google_calendar_link', 'created_at', 'updated_at',
];

export const newsQuery = (includeDrafts) => JSON.stringify({
  structuredQuery: {
    from: [{ collectionId: 'news' }],
    select: { fields: FIELDS.map((fieldPath) => ({ fieldPath })) },
    ...(!includeDrafts && {
      where: { fieldFilter: { field: { fieldPath: 'status' }, op: 'EQUAL', value: { stringValue: 'published' } } },
    }),
  },
});

const decode = (v) => {
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(decode);
  if ('mapValue' in v) return decodeFields(v.mapValue.fields);
  return null;
};
const decodeFields = (fields = {}) => Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, decode(v)]));

export async function readNews(response) {
  if (!response.ok) throw new Error(`News request failed (${response.status})`);
  return (await response.json())
    .filter((row) => row.document)
    .map(({ document }) => ({ ...decodeFields(document.fields), id: document.name.split('/').pop() }))
    .sort((a, b) => new Date(b.published_date || 0) - new Date(a.published_date || 0));
}

/** Answer to the request index.html already made, or null. Needs no Firebase code, so it is the fastest way to the news. */
export async function takeEarlyNews() {
  const early = window.earlyNews;
  window.earlyNews = null;
  try { const response = await early; return response ? await readNews(response) : null; } catch { return null; }
}
