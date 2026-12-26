// Titles and descriptions for search engines and link previews. Used by the pages and by scripts/seo.mjs.
export const SITE_NAME = 'SESG Research, BRAC University';
export const HOME_TITLE = 'SESG | Sustainable Energy & Smart Grid Research Group, BRACU';

export const PAGES = {
  '/': { title: HOME_TITLE, description: 'SESG at BRAC University, Dhaka, researches renewable energy integration, microgrids, energy storage, grid stability and AI for power systems.' },
  '/people': { title: 'People', description: 'Advisors, research assistants, alumni and collaborators of the Sustainable Energy and Smart Grid Research Group, Department of EEE, BRAC University.' },
  '/research': { title: 'Research Areas', description: 'Smart grids, microgrids, renewable integration, grid stability, energy storage, automation, and cybersecurity and AI for power systems at SESG.' },
  '/publications': { title: 'Publications', description: 'Journal articles, conference papers and book chapters by SESG, BRAC University, on power systems, renewable energy and microgrids, with BibTeX.' },
  '/projects': { title: 'Research Projects', description: 'Ongoing and completed research projects of the Sustainable Energy and Smart Grid Research Group, BRAC University.' },
  '/achievements': { title: 'Achievements', description: 'Awards, funding and recognition received by the Sustainable Energy and Smart Grid Research Group, BRAC University.' },
  '/news': { title: 'News & Events', description: 'News, seminars, webinars, industrial visits and training programs from SESG and the BSRM School of Engineering, BRAC University.' },
  '/contact': { title: 'Contact Us', description: 'Contact the Sustainable Energy and Smart Grid Research Group, Department of EEE, BRAC University, Merul Badda, Dhaka.' },
  '/gallery': { title: 'Photo Gallery', description: 'Photos of research, laboratories and energy systems from SESG, BRAC University.' },
  '/verify': { title: 'Verify a Certificate', description: 'Check a course certificate issued by SESG, BRAC University, using a BRACU ID.' },
  '/notes': { title: 'Student Notes', description: 'Free course notes on power system analysis, smart grids and renewable energy from SESG, BRAC University.' },
};

/** Search results cut titles after about 60 letters, so a long title gets a shorter ending or none. */
export const fullTitle = (title) => {
  if (!title || title === HOME_TITLE) return HOME_TITLE;
  const text = title.trim();
  return [`${text} | ${SITE_NAME}`, `${text} | SESG, BRACU`, `${text} | SESG`].find((t) => t.length <= 65) || text;
};

/** Descriptions are cut after about 160 letters. This ends them at a whole word instead. */
export const summary = (text, most = 158) => {
  const line = String(text || '').replace(/\s+/g, ' ').trim();
  return line.length <= most ? line : `${line.slice(0, most - 1).replace(/[\s,;:.–-]+\S*$/, '')}…`;
};

/** Where a page sits on the site: Home > News & Events > this story. */
export const trail = (path, title, origin) => {
  const parent = PAGES[`/${path.split('/')[1]}`];
  if (!parent || path.split('/').length < 3) return undefined;
  const steps = [['Home', '/'], [parent.title, `/${path.split('/')[1]}`], [title, path]];
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: steps.map(([name, to], i) => ({ '@type': 'ListItem', position: i + 1, name, item: origin + to })) };
};

export const ORGANIZATION = { '@type': 'ResearchOrganization', name: 'Sustainable Energy and Smart Grid Research Group', alternateName: 'SESG', parentOrganization: { '@type': 'CollegeOrUniversity', name: 'BRAC University', url: 'https://www.bracu.ac.bd' } };

const absolute = (origin, url) => (!url || url.startsWith('data:') ? undefined : url.startsWith('/') ? origin + url : url);

export const articleData = (item, url, origin) => ({
  '@context': 'https://schema.org', '@type': item.subject ? 'LearningResource' : 'NewsArticle', headline: item.title, description: item.excerpt || undefined,
  image: absolute(origin, item.image || item.featured_image), datePublished: item.published_date || undefined, dateModified: item.updated_at || undefined,
  author: item.author ? { '@type': 'Person', name: item.author } : undefined, publisher: ORGANIZATION, mainEntityOfPage: url, keywords: item.tags?.join(', ') || undefined,
});
export const projectData = (p, url, origin) => ({
  '@context': 'https://schema.org', '@type': 'ResearchProject', name: p.name, description: p.description || undefined, url, image: absolute(origin, p.image), foundingDate: p.start_date?.slice(0, 10), dissolutionDate: (p.status === 'completed' && p.end_date?.slice(0, 10)) || undefined, parentOrganization: ORGANIZATION,
});
export const achievementData = (a, url, origin) => ({
  '@context': 'https://schema.org', '@type': 'Article', headline: a.name, description: a.description || undefined, url, image: absolute(origin, a.image), datePublished: a.year ? String(a.year) : undefined, author: ORGANIZATION, publisher: ORGANIZATION,
});
export const personData = (p, origin) => ({
  '@type': 'Person', name: p.name, jobTitle: p.title || undefined, image: absolute(origin, p.image), url: p.website || undefined, worksFor: p.category === 'alumni' ? undefined : ORGANIZATION, alumniOf: p.category === 'alumni' ? ORGANIZATION : undefined,
  sameAs: Object.values(p.social_links || {}).filter((l) => /^https?:\/\/(?!(www\.)?gmail\.com)/.test(l || '')),
});
export const publicationData = (p) => ({
  '@type': 'ScholarlyArticle', headline: p.title, author: [p.authors].flat().filter(Boolean).map((name) => ({ '@type': 'Person', name })), datePublished: p.year ? String(p.year) : undefined, url: p.link || undefined,
  isPartOf: p.journal_name || p.conference_name || p.book_title ? { '@type': 'PublicationIssue', name: p.journal_name || p.conference_name || p.book_title } : undefined,
});
export const listData = (items) => ({ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, item })) });

/** The 3D model, and on phones the picture, in the header of each research area. */
export const AREA_MODELS = { 1: 'communication', 2: 'microgrid', 3: 'renewables', 4: 'transmission', 5: 'storage', 6: 'automation', 7: 'security' };
