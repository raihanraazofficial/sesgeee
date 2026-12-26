// Titles and descriptions for search engines and link previews. Used by the pages and by scripts/seo.mjs.
export const SITE_NAME = 'SESG Research, BRAC University';
export const HOME_TITLE = 'SESG Research | Sustainable Energy & Smart Grid Research Group, BRAC University';

export const PAGES = {
  '/': { title: HOME_TITLE, description: 'The Sustainable Energy and Smart Grid Research Group (SESG) at BRAC University, Dhaka, works on renewable energy integration, microgrids, energy storage, grid stability and AI for power systems.' },
  '/people': { title: 'People', description: 'Advisors, research assistants, alumni and collaborators of the Sustainable Energy and Smart Grid Research Group, Department of EEE, BRAC University.' },
  '/research': { title: 'Research Areas', description: 'SESG research areas: smart grid technologies, microgrids, renewable energy integration, grid optimization and stability, energy storage, power system automation, and cybersecurity and AI for power infrastructure.' },
  '/publications': { title: 'Publications', description: 'Journal articles, conference papers and book chapters by SESG, BRAC University, on power systems, renewable energy, microgrids and machine learning, with citations and BibTeX.' },
  '/projects': { title: 'Research Projects', description: 'Ongoing and completed research projects of the Sustainable Energy and Smart Grid Research Group, BRAC University.' },
  '/achievements': { title: 'Achievements', description: 'Awards, funding and recognition received by the Sustainable Energy and Smart Grid Research Group, BRAC University.' },
  '/news': { title: 'News & Events', description: 'News, seminars, webinars, industrial visits and training programs from SESG and the BSRM School of Engineering, BRAC University.' },
  '/contact': { title: 'Contact Us', description: 'Contact the Sustainable Energy and Smart Grid Research Group, Department of EEE, BRAC University, Merul Badda, Dhaka.' },
  '/gallery': { title: 'Photo Gallery', description: 'Photos of research, laboratories and energy systems from SESG, BRAC University.' },
  '/verify': { title: 'Verify a Certificate', description: 'Check a course certificate issued by SESG, BRAC University, using a BRACU ID.' },
  '/notes': { title: 'Student Notes', description: 'Free course notes on power system analysis, smart grids and renewable energy from SESG, BRAC University.' },
};

export const fullTitle = (title) => (!title || title === HOME_TITLE ? HOME_TITLE : `${title} | ${SITE_NAME}`);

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
export const personData = (p, origin) => ({
  '@type': 'Person', name: p.name, jobTitle: p.title || undefined, image: absolute(origin, p.image), url: p.website || undefined, worksFor: p.category === 'alumni' ? undefined : ORGANIZATION, alumniOf: p.category === 'alumni' ? ORGANIZATION : undefined,
  sameAs: Object.values(p.social_links || {}).filter((l) => /^https?:\/\/(?!(www\.)?gmail\.com)/.test(l || '')),
});
export const publicationData = (p) => ({
  '@type': 'ScholarlyArticle', headline: p.title, author: [p.authors].flat().filter(Boolean).map((name) => ({ '@type': 'Person', name })), datePublished: p.year ? String(p.year) : undefined, url: p.link || undefined,
  isPartOf: p.journal_name || p.conference_name || p.book_title ? { '@type': 'PublicationIssue', name: p.journal_name || p.conference_name || p.book_title } : undefined,
});
export const listData = (items) => ({ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, item })) });
