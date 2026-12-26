// The words of each page as plain HTML. Bing and AI assistants such as ChatGPT, Claude and Perplexity mostly
// read a page without running its JavaScript. Browsers remove this copy before drawing the page (see index.html).
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').trim();
const list = (items) => (items.length ? `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>` : '');
const link = (href, text) => `<a href="${esc(href)}">${esc(text)}</a>`;
const para = (text) => (text ? `<p>${esc(text)}</p>` : '');
const day = (value) => (value && !Number.isNaN(Date.parse(value)) ? new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Dhaka' }) : '');
const newest = (field) => (a, b) => String(b[field] || '').localeCompare(String(a[field] || ''));
const month = (value) => day(value).replace(/^\d+ /, '');

/** Keeps headings, paragraphs and lists of a saved article. Attributes, pictures and scripts are dropped. */
export const articleText = (html) => String(html || '')
  .replace(/<(script|style|iframe|svg)\b[\s\S]*?<\/\1>/gi, '')
  .replace(/<h1\b/gi, '<h2').replace(/<\/h1>/gi, '</h2>')
  .replace(/<(\/?)([a-z][a-z0-9]*)\b[^>]*>/gi, (_, close, tag) => (/^(h[2-6]|p|ul|ol|li|table|tr|td|th|blockquote|pre)$/i.test(tag) ? `<${close}${tag.toLowerCase()}>` : ' '))
  .replace(/<(?!\/?(?:h[2-6]|p|ul|ol|li|table|tr|td|th|blockquote|pre)>)/gi, '&lt;')
  .replace(/<(p|li|h[2-6])>(\s|&nbsp;)*<\/\1>/g, '').replace(/[ \t]+/g, ' ');

const GROUPS = [['advisors', 'Advisors'], ['team_members', 'Team members'], ['alumni', 'Alumni'], ['collaborators', 'Collaborators']];
const person = (p) => `${p.website ? link(p.website, p.name) : esc(p.name)}${[p.title, p.department].filter(Boolean).length ? `, ${esc([p.title, p.department].filter(Boolean).map((x) => x.trim()).join(', '))}` : ''}${p.bio ? `. ${esc(p.bio)}` : ''}`;
export const citation = (p) => {
  const where = [p.journal_name || p.conference_name || p.book_title, p.volume && `vol. ${p.volume}`, p.issue && `no. ${p.issue}`, p.pages && `pp. ${p.pages}`, p.year].filter(Boolean).join(', ');
  return { authors: [p.authors].flat().filter(Boolean).join(', '), where };
};

export const pageText = ({ people, publications, projects, achievements, news, notes, areas, objectives, issuers, contact, pathOf, areaPath }) => {
  const byGroup = GROUPS.map(([id, name]) => [name, people.filter((p) => p.category === id).sort((a, b) => (Number(a.display_order) || 99) - (Number(b.display_order) || 99))]).filter(([, l]) => l.length);
  const papers = [...publications].sort(newest('year'));
  const paper = (p) => { const c = citation(p); return `${esc(c.authors)}. ${p.link ? link(p.link, p.title) : esc(p.title)}. ${esc(c.where)}.`; };
  const stories = [...news].sort(newest('published_date'));
  const story = (section) => (n) => `${link(pathOf(section, n), n.title)}${n.published_date ? ` (${day(n.published_date)})` : ''}${n.excerpt ? `. ${esc(n.excerpt)}` : ''}`;
  const area = (a) => `${link(areaPath(a), a.title)}. ${esc(a.description)}`;
  const address = `<p>Email: ${link(`mailto:${contact}`, contact)}<br />BRAC University, Kha 224 Bir Uttam Rafiqul Islam Ave, Merul Badda, Dhaka-1212, Bangladesh<br />Sunday to Thursday, 9:00 AM to 5:00 PM</p>`;
  const pages = {
    '/': `<h2>Objectives</h2>${list(objectives.map(esc))}<h2>Research areas</h2>${list(areas.map(area))}<h2>People</h2>${byGroup.map(([n, l]) => `<h3>${n}</h3>${list(l.map(person))}`).join('')}<h2>Recent publications</h2>${list(papers.slice(0, 5).map(paper))}<h2>Latest news</h2>${list(stories.slice(0, 5).map(story('news')))}<h2>Contact</h2>${address}`,
    '/people': byGroup.map(([n, l]) => `<h2>${n}</h2>${list(l.map(person))}`).join(''),
    '/research': list(areas.map(area)),
    '/publications': list(papers.map(paper)),
    '/projects': [...projects].sort(newest('start_date')).map((p) => `<h2>${link(pathOf('projects', p), p.name)}</h2>${para([p.status, [month(p.start_date), month(p.end_date)].filter(Boolean).join(' to ')].filter(Boolean).join(', '))}${para(p.description)}`).join(''),
    '/achievements': list(achievements.map((a) => `${link(pathOf('achievements', a), a.name)} (${esc(a.year)}). ${esc(a.description)}`)),
    '/news': list(stories.map(story('news'))),
    '/notes': list(notes.map(story('notes'))),
    '/contact': address,
    '/verify': para('Certificates of courses and training run by SESG can be checked on this page with the BRACU ID of the person who took the course.') + (issuers.length ? `<h2>Certificates are issued by</h2>${list(issuers.map((i) => esc(i.replace(';', ','))))}` : ''),
  };
  areas.forEach((a) => { pages[areaPath(a)] = `${para(a.research_overview || a.detailed_description)}${a.research_objectives?.length ? `<h2>Research objectives</h2>${list(a.research_objectives.map(esc))}` : ''}${a.key_applications?.length ? `<h2>Where it is applied</h2>${list(a.key_applications.map(esc))}` : ''}`; });
  achievements.forEach((a) => { pages[pathOf('achievements', a)] = `${para([a.category, a.year, a.organization, a.recipient].filter(Boolean).join(', '))}${articleText(a.content)}`; });
  projects.forEach((p) => { pages[pathOf('projects', p)] = `${para([p.status, [month(p.start_date), month(p.end_date)].filter(Boolean).join(' to '), p.research_area, p.team_leader && `led by ${p.team_leader}`, p.funded_by && !/^n\/?a$/i.test(p.funded_by) && `funded by ${p.funded_by}`].filter(Boolean).join(', '))}${articleText(p.content)}`; });
  [['news', news], ['notes', notes]].forEach(([section, items]) => items.forEach((n) => { pages[pathOf(section, n)] = `${para([n.author && `By ${n.author}`, day(n.published_date)].filter(Boolean).join(', '))}${articleText(n.content)}`; }));
  return pages;
};
