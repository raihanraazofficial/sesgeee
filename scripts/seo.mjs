// Runs after "vite build". Writes sitemap.xml and robots.txt, and gives every page its own HTML file with the
// right title, description and preview, because Facebook, WhatsApp and LinkedIn do not run the site's JavaScript.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { articleData, fullTitle, listData, PAGES, personData, publicationData } from '../src/data/seo.js';
import { RESEARCH_AREAS, STARTER_NOTES } from '../src/data/defaults.js';

const out = process.argv[2] || 'dist';
const host = process.env.SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || 'sesgeee.vercel.app';
const origin = (/^https?:/.test(host) ? host : `https://${host}`).replace(/\/$/, '');
const project = process.env.VITE_FIREBASE_PROJECT_ID || 'sesgrg-website';
const base = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`;

const decode = (v) => ('arrayValue' in v ? (v.arrayValue.values || []).map(decode) : 'mapValue' in v ? fields(v.mapValue.fields) : 'integerValue' in v ? Number(v.integerValue) : 'nullValue' in v ? null : Object.values(v)[0]);
const fields = (f = {}) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, decode(v)]));
const load = async (collectionId, names, publishedOnly) => {
  const response = await fetch(`${base}:runQuery`, {
    method: 'POST', signal: AbortSignal.timeout(20000),
    body: JSON.stringify({ structuredQuery: {
      from: [{ collectionId }], select: { fields: names.map((fieldPath) => ({ fieldPath })) },
      ...(publishedOnly && { where: { fieldFilter: { field: { fieldPath: 'status' }, op: 'EQUAL', value: { stringValue: 'published' } } } }),
    } }),
  });
  if (!response.ok) throw new Error(`${collectionId}: ${response.status}`);
  return (await response.json()).filter((r) => r.document).map(({ document: d }) => ({ ...fields(d.fields), id: d.name.split('/').pop() }));
};
// The site must still deploy when the database is out of reach; it only loses the per-article previews.
const safely = (promise, fallback = []) => promise.catch((error) => { console.warn(`seo: skipped ${error.message}`); return fallback; });

const [news, notesSaved, people, publications, areasSaved] = await Promise.all([
  safely(load('news', ['title', 'excerpt', 'author', 'published_date', 'updated_at', 'image', 'tags', 'status'], true)),
  safely(load('notes', ['title', 'excerpt', 'author', 'subject', 'published_date', 'updated_at', 'featured_image', 'tags', 'status'], true)),
  safely(load('people', ['name', 'title', 'category', 'website', 'image', 'social_links'])),
  safely(load('publications', ['title', 'authors', 'year', 'link', 'journal_name', 'conference_name', 'book_title'])),
  safely(load('research_areas', ['title', 'description', 'image'])),
]);
const notes = notesSaved.length ? notesSaved : STARTER_NOTES;
const areas = areasSaved.length ? areasSaved : RESEARCH_AREAS;
const slugify = (text) => (text || '').toLowerCase().replace(/&|\band\b/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const pages = Object.entries(PAGES).map(([path, p]) => ({ path, ...p }));
pages.find((p) => p.path === '/people').data = people.length ? listData(people.map((p) => personData(p, origin))) : undefined;
pages.find((p) => p.path === '/publications').data = publications.length ? listData(publications.map(publicationData)) : undefined;
areas.forEach((a) => pages.push({ path: `/research/${slugify(a.title)}`, title: a.title, description: `${a.description || ''} Research by SESG, BRAC University.`.trim(), image: a.image }));
[...news.map((n) => ['news', n]), ...notes.map((n) => ['notes', n])].forEach(([section, item]) => {
  const path = `/${section}/${item.id.slice(0, 6)}`;
  pages.push({ path, title: item.title, description: item.excerpt, image: item.image || item.featured_image, type: 'article', modified: item.updated_at || item.published_date, data: articleData(item, origin + path, origin) });
});

const attr = (s) => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\s+/g, ' ').trim();
const template = readFileSync(`${out}/index.html`, 'utf8');
for (const page of pages) {
  const url = origin + (page.path === '/' ? '/' : page.path);
  const title = fullTitle(page.title), description = attr(page.description || PAGES['/'].description).slice(0, 300);
  const image = page.image && !page.image.startsWith('data:') ? new URL(page.image, origin).href : `${origin}/og.jpg`;
  const head = [
    `<meta name="description" content="${description}" />`, `<link rel="canonical" href="${attr(url)}" />`,
    `<meta property="og:site_name" content="SESG Research" />`, `<meta property="og:title" content="${attr(title)}" />`, `<meta property="og:description" content="${description}" />`,
    `<meta property="og:type" content="${page.type || 'website'}" />`, `<meta property="og:url" content="${attr(url)}" />`, `<meta property="og:image" content="${attr(image)}" />`, `<meta name="twitter:card" content="summary_large_image" />`,
    page.data && `<script type="application/ld+json" id="page-data">${JSON.stringify(page.data).replace(/</g, '\\u003c')}</script>`,
  ].filter(Boolean).join('\n    ');
  const html = template
    .replace(/<title>.*?<\/title>/s, () => `<title>${attr(title)}</title>`)
    .replace(/\s*<!-- seo -->.*?<!-- \/seo -->/s, () => `\n    ${head}`)
    .replace(/<noscript>.*?<\/noscript>/s, () => `<noscript><h1>${attr(page.title)}</h1><p>${description}</p><p>This site needs JavaScript to show the full page.</p></noscript>`);
  const folder = page.path === '/' ? out : `${out}${page.path}`;
  mkdirSync(folder, { recursive: true });
  writeFileSync(`${folder}/index.html`, html);
}

const day = (value) => (value && !Number.isNaN(Date.parse(value)) ? `<lastmod>${new Date(value).toISOString().slice(0, 10)}</lastmod>` : '');
writeFileSync(`${out}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>${attr(origin + p.path)}</loc>${day(p.modified)}</url>`).join('\n')}\n</urlset>\n`);
writeFileSync(`${out}/robots.txt`, `User-agent: *\nDisallow: /admin\n\nSitemap: ${origin}/sitemap.xml\n`);
console.log(`seo: ${pages.length} pages for ${origin}`);
