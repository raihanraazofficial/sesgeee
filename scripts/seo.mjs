// Runs after "vite build". Writes sitemap.xml and robots.txt, and gives every page its own HTML file with the
// right title, description and preview, because Facebook, WhatsApp and LinkedIn do not run the site's JavaScript.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { achievementData, articleData, fullTitle, listData, PAGES, personData, projectData, publicationData, summary, trail } from '../src/data/seo.js';
import { citation, esc, pageText } from './page-text.mjs';
import { pictureSize } from './picture-size.mjs';
import { DEFAULT_SETTINGS, OBJECTIVES, RESEARCH_AREAS, STARTER_NOTES } from '../src/data/defaults.js';

const out = process.argv[2] || 'dist';
const host = process.env.SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || 'sesgeee.vercel.app';
const origin = (/^https?:/.test(host) ? host : `https://${host}`).replace(/\/$/, '');
const project = process.env.VITE_FIREBASE_PROJECT_ID || 'sesgrg-website';
const base = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`;

const decode = (v) => ('arrayValue' in v ? (v.arrayValue.values || []).map(decode) : 'mapValue' in v ? fields(v.mapValue.fields) : 'integerValue' in v ? Number(v.integerValue) : 'nullValue' in v ? null : Object.values(v)[0]);
const fields = (f = {}) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, decode(v)]));
const load = async (collectionId) => {
  const response = await fetch(`${base}:runQuery`, {
    method: 'POST', signal: AbortSignal.timeout(30000),
    body: JSON.stringify({ structuredQuery: {
      from: [{ collectionId }],
      ...(['news', 'notes'].includes(collectionId) && { where: { fieldFilter: { field: { fieldPath: 'status' }, op: 'EQUAL', value: { stringValue: 'published' } } } }),
    } }),
  });
  if (!response.ok) throw new Error(`${collectionId}: ${response.status}`);
  return (await response.json()).filter((r) => r.document).map(({ document: d }) => ({ ...fields(d.fields), id: d.name.split('/').pop() }));
};

// A copy of the public content goes into /data. The site shows it when the database does not answer (src/data/publicStore.js).
// Long stories get a file each, and their list leaves the story out.
const STORIES = ['news', 'notes', 'projects', 'achievements'];
const saveCopy = (name, items) => {
  mkdirSync(`${out}/data/${name}`, { recursive: true });
  if (STORIES.includes(name)) items.forEach((item) => writeFileSync(`${out}/data/${name}/${item.id}.json`, JSON.stringify(item)));
  const list = name === 'news' ? [...items].sort((a, b) => new Date(b.published_date || 0) - new Date(a.published_date || 0)) : items;
  writeFileSync(`${out}/data/${name}.json`, JSON.stringify(STORIES.includes(name) && name !== 'notes' ? list.map(({ content, ...item }) => item) : list));
};
// When the database is out of reach during a deploy, the copy of the previous deploy is carried over.
const earlierCopy = async (name) => {
  const get = async (path) => {
    if (existsSync(`${out}/data/${path}.json`)) return JSON.parse(readFileSync(`${out}/data/${path}.json`, 'utf8'));
    const response = await fetch(`${origin}/data/${path}.json`, { signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error(`no earlier copy (${response.status})`);
    return response.json();
  };
  const items = await get(name);
  return STORIES.includes(name) ? Promise.all(items.map((item) => get(`${name}/${item.id}`))) : items;
};
const content = async (name) => {
  let items;
  try { items = await load(name); } catch (error) {
    console.warn(`seo: database, ${error.message}`);
    try { items = await earlierCopy(name); console.warn(`seo: ${name} taken from the previous deploy`); } catch (problem) { console.warn(`seo: skipped ${name}, ${problem.message}`); return []; }
  }
  saveCopy(name, items);
  return items;
};

const [news, notesSaved, people, publications, areasSaved, projects, achievements] = await Promise.all(
  ['news', 'notes', 'people', 'publications', 'research_areas', 'projects', 'achievements', 'photo_gallery', 'home_slides', 'settings'].map(content),
);
const notes = notesSaved.length ? notesSaved : STARTER_NOTES;
const areas = areasSaved.length ? areasSaved : RESEARCH_AREAS;
const slugify = (text) => (text || '').toLowerCase().replace(/&|\band\b/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const CONTACT = readFileSync('src/lib/utils.js', 'utf8').match(/CONTACT_EMAIL = '(.+?)'/)[1];
const areaPath = (a) => `/research/${slugify(a.title)}`, pathOf = (section, item) => `/${section}/${item.id.slice(0, 6)}`;
const words = pageText({ people, publications, projects, achievements, news, notes, areas, objectives: OBJECTIVES, issuers: DEFAULT_SETTINGS.certificate_issuers, contact: CONTACT, pathOf, areaPath });

const pages = Object.entries(PAGES).map(([path, p]) => ({ path, ...p }));
pages.find((p) => p.path === '/people').data = people.length ? listData(people.map((p) => personData(p, origin))) : undefined;
pages.find((p) => p.path === '/publications').data = publications.length ? listData(publications.map(publicationData)) : undefined;
areas.forEach((a) => pages.push({ path: areaPath(a), title: a.title, description: `${a.description || ''} Research by SESG, BRAC University.`.trim(), image: a.image }));
achievements.forEach((a) => { const path = pathOf('achievements', a); pages.push({ path, title: a.name, description: a.description, image: a.image, story: ['achievements', a], type: 'article', modified: a.updated_at, data: achievementData(a, origin + path, origin) }); });
projects.forEach((p) => { const path = pathOf('projects', p); pages.push({ path, title: p.name, description: p.description, image: p.image, story: ['projects', p], type: 'article', modified: p.updated_at, data: projectData(p, origin + path, origin) }); });
[...news.map((n) => ['news', n]), ...notes.map((n) => ['notes', n])].forEach(([section, item]) => {
  const path = pathOf(section, item);
  pages.push({ path, title: item.title, description: item.excerpt, image: item.image || item.featured_image, story: [section, item], type: 'article', modified: item.updated_at || item.published_date, data: articleData(item, origin + path, origin) });
});

// The cover of an article: its size, so that its place is kept free, and the same smaller copies that the page asks for (src/lib/utils.js).
const hosts = JSON.parse(readFileSync('vercel.json', 'utf8')).images.remotePatterns.map((p) => p.hostname);
const smaller = (src, width) => {
  if (width <= 800 && /^\/(areas|banners|events-photos|photos)\/[\w-]+\.webp$/.test(src)) return src.replace(/^\/([\w-]+)\//, '/$1/small/');
  return /^https:/.test(src) && process.env.VERCEL && hosts.includes(new URL(src).hostname) ? `/_vercel/image?url=${encodeURIComponent(src)}&w=${width}&q=75` : src;
};
const measure = async (src) => {
  try {
    if (src.startsWith('/')) return pictureSize(readFileSync(`${out}${src}`));
    const response = await fetch(src, { signal: AbortSignal.timeout(8000) });
    return response.ok ? pictureSize(Buffer.from(await response.arrayBuffer())) : null;
  } catch { return null; }
};
await Promise.all(pages.filter((p) => p.story && p.image && !p.image.startsWith('data:')).map(async (p) => { p.size = await measure(p.image); }));
/** What the page itself should know before any request: the article without its text, and the size of its cover. */
const storyHead = ({ story: [type, { content, ...item }], image, size }) => [
  STORY_STYLE,
  size && `<link rel="preload" as="image" href="${attr(smaller(image, 800))}" media="(max-width: 639px)" fetchpriority="high" />`,
  size && `<link rel="preload" as="image" href="${attr(smaller(image, 1200))}" media="(min-width: 640px)" fetchpriority="high" />`,
  `<script>window.story = ${JSON.stringify({ type, item: Object.fromEntries(Object.entries(item).filter(([, v]) => !String(v).startsWith('data:'))), cover: size ? { src: image, width: size[0], height: size[1] } : null }).replace(/</g, '\\u003c')}; window.story.answer = fetch(${JSON.stringify(`${base}:batchGet`)}, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: ${JSON.stringify(JSON.stringify({ documents: [`${base.slice(base.indexOf('projects/'))}/${type}/${item.id}`] }))} }).catch(function () {});</script>`,
].filter(Boolean).join('\n    ');

// The first view of an article as plain HTML: the same title and cover, in the same places as in src/components/ArticleLayout.jsx.
const STORY_STYLE = `<style>.story .shell-band { height: auto; min-height: 300px; } .story .shell-in { max-width: 72rem; margin: 0 auto; padding: 142px 16px 56px; box-sizing: border-box; } .story .shell-band p { display: block; max-width: 56rem; font: 700 1.875rem/1.14 'Archivo Variable', system-ui, sans-serif; font-stretch: 112%; } .story img { display: block; width: 100%; height: auto; border-radius: 1.5rem; } .story .wide .shell-in { padding-bottom: 200px; } .story .shell-cover { position: relative; max-width: 72rem; margin: -96px auto 0; padding: 0 16px; box-sizing: border-box; } .story .tall img { margin-top: 112px; border-radius: 1rem; } @media (min-width: 640px) { .story .shell-in { padding: 142px 24px 56px; } .story .shell-band p { font-size: 2.7rem; } .story .wide .shell-in { padding-bottom: 272px; } .story .shell-cover { margin-top: -176px; padding: 0 24px; } } @media (min-width: 1024px) { .story .tall .shell-in { display: grid; grid-template-columns: 1.35fr 1fr; gap: 40px; align-items: center; padding-top: 32px; } .story .tall img { margin: 0; } }</style>`;
const storyShell = ({ title, image, size }) => {
  const cover = size && `<picture><source media="(max-width: 639px)" srcset="${attr(smaller(image, 800))}" /><img src="${attr(smaller(image, 1200))}" width="${size[0]}" height="${size[1]}" alt="" fetchpriority="high" /></picture>`;
  const wide = size && size[0] / size[1] >= 1.25;
  return `<div id="shell" class="story"><div class="shell-bar"></div><div class="shell-band ${wide ? 'wide' : size ? 'tall' : ''}"><div class="shell-in"><p>${attr(title)}</p>${size && !wide ? cover : ''}</div></div>${wide ? `<div class="shell-cover">${cover}</div>` : ''}</div>`;
};

const attr = (s) => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\s+/g, ' ').trim();
const template = readFileSync(`${out}/index.html`, 'utf8');
for (const page of pages) {
  const url = origin + (page.path === '/' ? '/' : page.path);
  const title = fullTitle(page.title), description = attr(summary(page.description || PAGES['/'].description)), path = trail(page.path, page.title, origin);
  const image = page.image && !page.image.startsWith('data:') ? new URL(page.image, origin).href : `${origin}/og.jpg`;
  const head = [
    `<meta name="description" content="${description}" />`, `<link rel="canonical" href="${attr(url)}" />`,
    `<meta property="og:site_name" content="Sustainable Energy and Smart Grid Research Group" />`, `<meta property="og:title" content="${attr(title)}" />`, `<meta property="og:description" content="${description}" />`,
    `<meta property="og:type" content="${page.type || 'website'}" />`, `<meta property="og:url" content="${attr(url)}" />`, `<meta property="og:image" content="${attr(image)}" />`, `<meta name="twitter:card" content="summary_large_image" />`,
    path && `<script type="application/ld+json" id="page-trail">${JSON.stringify(path).replace(/</g, '\\u003c')}</script>`,
    page.story && page.story[1].id && storyHead(page),
    page.data && `<script type="application/ld+json" id="page-data">${JSON.stringify(page.data).replace(/</g, '\\u003c')}</script>`,
  ].filter(Boolean).join('\n    ');
  const html = template
    // The title is part of the page itself, in the place where React draws it a moment later.
    .replace(/<!-- shell -->.*?<!-- \/shell -->/s, (all) => (page.story?.[1].id ? storyShell(page) : /^\/[a-z]+$/.test(page.path) || page.path.startsWith('/research/') ? `<div id="shell" class="page"><div class="shell-bar"></div><div class="shell-band"><p>${attr(page.title)}</p></div></div>` : all))
    .replace(/<title>.*?<\/title>/s, () => `<title>${attr(title)}</title>`)
    .replace(/\s*<!-- seo -->.*?<!-- \/seo -->/s, () => `\n    ${head}`)
    .replace(/<!-- text -->.*?<!-- \/text -->/s, () => `<noscript><style>#shell{display:none}#page-text{max-width:48rem;margin:2rem auto;padding:0 1rem;font:1rem/1.6 system-ui,sans-serif}</style></noscript>
    <article id="page-text"><nav>${Object.entries(PAGES).map(([path, p]) => `<a href="${path}">${esc(path === '/' ? 'SESG home' : p.title)}</a>`).join(' ')}</nav><h1>${attr(page.title)}</h1><p>${attr(page.description || PAGES['/'].description)}</p>${words[page.path] || ''}</article>
    <script>document.getElementById('page-text').remove();</script>`);
  const folder = page.path === '/' ? out : `${out}${page.path}`;
  mkdirSync(folder, { recursive: true });
  writeFileSync(`${folder}/index.html`, html);
}

const day = (value) => (value && !Number.isNaN(Date.parse(value)) ? `<lastmod>${new Date(value).toISOString().slice(0, 10)}</lastmod>` : '');
writeFileSync(`${out}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>${attr(origin + p.path)}</loc>${day(p.modified)}</url>`).join('\n')}\n</urlset>\n`);
writeFileSync(`${out}/robots.txt`, `User-agent: *\nDisallow: /admin\n\nSitemap: ${origin}/sitemap.xml\n`);
// A short guide for AI assistants, see llmstxt.org
const md = (s) => String(s || '').replace(/\s+/g, ' ').replace(/([[\]])/g, '\\$1').trim();
const group = (id) => people.filter((p) => p.category === id).map((p) => `- ${md(p.name)}${p.title ? `, ${md(p.title)}` : ''}${p.department ? `, ${md(p.department)}` : ''}${p.website ? `: ${p.website}` : ''}`).join('\n');
const sections = [
  ['Pages', Object.entries(PAGES).filter(([p]) => p !== '/').map(([p, x]) => `- [${md(x.title)}](${origin}${p}): ${md(x.description)}`).join('\n')],
  ['Research areas', areas.map((a) => `- [${md(a.title)}](${origin}${areaPath(a)}): ${md(a.description)}`).join('\n')],
  ['Advisors', group('advisors')], ['Team members', group('team_members')], ['Alumni', group('alumni')], ['Collaborators', group('collaborators')],
  ['Publications', [...publications].sort((a, b) => Number(b.year || 0) - Number(a.year || 0)).map((p) => { const c = citation(p); return `- ${md(c.authors)}. ${p.link ? `[${md(p.title)}](${p.link.trim()})` : md(p.title)}. ${md(c.where)}.`; }).join('\n')],
  ['Projects', projects.map((p) => `- [${md(p.name)}](${origin}${pathOf('projects', p)})${p.status ? ` (${md(p.status)})` : ''}`).join('\n')],
  ['News and events', [...news].sort((a, b) => String(b.published_date).localeCompare(String(a.published_date))).map((n) => `- [${md(n.title)}](${origin}${pathOf('news', n)}): ${md(n.excerpt)}`).join('\n')],
  ['Contact', `- Email: ${CONTACT}\n- BRAC University, Kha 224 Bir Uttam Rafiqul Islam Ave, Merul Badda, Dhaka-1212, Bangladesh`],
].filter(([, body]) => body);
writeFileSync(`${out}/llms.txt`, `# Sustainable Energy and Smart Grid Research Group (SESG), BRAC University\n\n> ${PAGES['/'].description}\n\n${sections.map(([name, body]) => `## ${name}\n\n${body}\n`).join('\n')}`);
console.log(`seo: ${pages.length} pages for ${origin}`);
