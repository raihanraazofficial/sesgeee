// Runs after "vite build". Writes sitemap.xml and robots.txt, and gives every page its own HTML file with the
// right title, description and preview, because Facebook, WhatsApp and LinkedIn do not run the site's JavaScript.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { achievementData, AREA_MODELS, articleData, fullTitle, listData, PAGES, personData, projectData, publicationData, summary, trail } from '../src/data/seo.js';
import { citation, esc, pageText } from './page-text.mjs';
import { DEFAULT_SETTINGS, OBJECTIVES, RESEARCH_AREAS, STARTER_NOTES } from '../src/data/defaults.js';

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

const [news, notesSaved, people, publications, areasSaved, projects, achievements] = await Promise.all([
  safely(load('news', ['title', 'excerpt', 'author', 'published_date', 'updated_at', 'image', 'tags', 'status', 'content'], true)),
  safely(load('notes', ['title', 'excerpt', 'author', 'subject', 'published_date', 'updated_at', 'featured_image', 'tags', 'status', 'content'], true)),
  safely(load('people', ['name', 'title', 'category', 'website', 'image', 'social_links', 'department', 'bio', 'display_order'])),
  safely(load('publications', ['title', 'authors', 'year', 'link', 'journal_name', 'conference_name', 'book_title', 'volume', 'issue', 'pages'])),
  safely(load('research_areas', ['title', 'description', 'image', 'detailed_description', 'research_overview', 'research_objectives', 'key_applications'])),
  safely(load('projects', ['name', 'status', 'description', 'start_date', 'end_date', 'research_area', 'team_leader', 'funded_by', 'image', 'content', 'updated_at'])),
  safely(load('achievements', ['name', 'description', 'year', 'category', 'organization', 'recipient', 'image', 'content', 'updated_at'])),
]);
const notes = notesSaved.length ? notesSaved : STARTER_NOTES;
const areas = areasSaved.length ? areasSaved : RESEARCH_AREAS;
const slugify = (text) => (text || '').toLowerCase().replace(/&|\band\b/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const CONTACT = readFileSync('src/lib/utils.js', 'utf8').match(/CONTACT_EMAIL = '(.+?)'/)[1];
const areaPath = (a) => `/research/${slugify(a.title)}`, pathOf = (section, item) => `/${section}/${item.id.slice(0, 6)}`;
const words = pageText({ people, publications, projects, achievements, news, notes, areas, objectives: OBJECTIVES, issuers: DEFAULT_SETTINGS.certificate_issuers, contact: CONTACT, pathOf, areaPath });

const pages = Object.entries(PAGES).map(([path, p]) => ({ path, ...p }));
pages.find((p) => p.path === '/people').data = people.length ? listData(people.map((p) => personData(p, origin))) : undefined;
pages.find((p) => p.path === '/publications').data = publications.length ? listData(publications.map(publicationData)) : undefined;
areas.forEach((a) => pages.push({ model: AREA_MODELS[a.id], path: areaPath(a), title: a.title, description: `${a.description || ''} Research by SESG, BRAC University.`.trim(), image: a.image }));
achievements.forEach((a) => { const path = pathOf('achievements', a); pages.push({ path, title: a.name, description: a.description, image: a.image, type: 'article', modified: a.updated_at, data: achievementData(a, origin + path, origin) }); });
projects.forEach((p) => { const path = pathOf('projects', p); pages.push({ path, title: p.name, description: p.description, image: p.image, type: 'article', modified: p.updated_at, data: projectData(p, origin + path, origin) }); });
[...news.map((n) => ['news', n]), ...notes.map((n) => ['notes', n])].forEach(([section, item]) => {
  const path = pathOf(section, item);
  pages.push({ path, title: item.title, description: item.excerpt, image: item.image || item.featured_image, type: 'article', modified: item.updated_at || item.published_date, data: articleData(item, origin + path, origin) });
});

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
    page.data && `<script type="application/ld+json" id="page-data">${JSON.stringify(page.data).replace(/</g, '\\u003c')}</script>`,
  ].filter(Boolean).join('\n    ');
  // A still picture of the header shows first. Announced here, it arrives with the page instead of after the scripts.
  const model = page.model || (/^\/[a-z]+$/.test(page.path) && page.path.slice(1));
  const poster = model && existsSync(`${out}/posters/${model}.webp`) ? `<link rel="preload" as="image" href="/posters/${model}.webp" fetchpriority="high" media="(max-width: 1023px)" /><link rel="preload" as="image" href="/posters/wide/${model}.webp" fetchpriority="high" media="(min-width: 1024px)" />` : '';
  const html = template
    .replace(/<!-- poster -->.*?<!-- \/poster -->/s, () => poster)
    // The picture and the title are part of the page itself, in the place where React draws them a moment later.
    .replace(/<!-- shell -->.*?<!-- \/shell -->/s, (all) => (poster ? `<div id="shell" class="page"><div class="shell-bar"></div><div class="shell-band"><picture><source media="(min-width: 1024px)" srcset="/posters/wide/${model}.webp" /><img src="/posters/${model}.webp" alt="" fetchpriority="high" /></picture><p>${attr(page.title)}</p></div></div>` : all))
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
