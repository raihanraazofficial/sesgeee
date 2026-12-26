import React from 'react';
import { Award, BookOpen, Briefcase, Calendar, ExternalLink, FileText, FolderOpen, GalleryHorizontal, Images, Microscope, Users } from 'lucide-react';
import { useCollection, useData } from '@/contexts/DataContext';
import CrudPage, { Row } from '@/components/admin/CrudPage';
import { CategoryBadge, FeaturedBadge } from '@/components/common';
import { areaUrl, byOrder, cn, formatDate, formatDay, newsUrl, noteUrl } from '@/lib/utils';
import { byDisplayOrder } from '../People';
import { projectDate } from '../Projects';
import { Citation } from '@/components/PublicationList';

const useAreaNames = () => useCollection('researchAreas').items.map((a) => a.title);
const newestFirst = (a, b) => new Date(b.published_date || 0) - new Date(a.published_date || 0);
const thisYear = () => new Date().getFullYear();
const StatusBadge = ({ status }) => <span className={cn('chip', status === 'published' ? 'bg-primary-100 text-primary-800' : 'bg-gray-200 text-gray-800')}>{status === 'published' ? 'Published' : 'Draft'}</span>;
const STATUS = [['published', 'Published'], ['draft', 'Draft']];
const View = ({ href }) => <a className="icon-btn" href={href} target="_blank" rel="noopener noreferrer" aria-label="View"><ExternalLink className="h-4 w-4" /></a>;

const PEOPLE_TABS = [{ id: 'advisors', name: 'Advisors' }, { id: 'team_members', name: 'Team Members' }, { id: 'alumni', name: 'Alumni' }, { id: 'collaborators', name: 'Collaborators' }];
const PEOPLE_FIELDS = [
  { name: 'name', label: 'Name', required: true }, { name: 'title', label: 'Title', required: true },
  { name: 'department', label: 'Department' },
  { name: 'category', label: 'Group', type: 'select', initial: 'advisors', options: PEOPLE_TABS.map((t) => [t.id, t.name]), hint: 'When someone leaves, change this to Alumni. Nothing else is lost.' },
  { name: 'period', label: 'Years with SESG', placeholder: '2024 - 2026', show: (f) => f.category === 'alumni' },
  { name: 'current_position', label: 'Where they are now', placeholder: 'PhD student, University of ...', show: (f) => f.category === 'alumni' },
  { name: 'display_order', label: 'Display order', type: 'number', hint: 'Lower numbers come first.' },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'image', label: 'Photo', type: 'image' }, { name: 'website', label: 'Profile website', type: 'url' },
  { name: 'bio', label: 'Short bio', type: 'textarea', hint: 'Shown on the card. One or two sentences.' },
  { name: 'about', label: 'Full profile', type: 'textarea', rows: 12, hint: 'Shown after "View Profile" when there is no website link. Start a line with ## for a heading and with - for a bullet.' },
  { name: 'research_interests', label: 'Research interests', type: 'list', wide: true, hint: 'Separate with commas.' },
  { name: 'paper_names', label: 'Other spellings of the name in papers', type: 'list', wide: true, hint: 'Members are highlighted in publications automatically. Add a spelling here only if one is missed.' },
  { heading: 'Research and social links' },
  ...[['google_scholar', 'Google Scholar'], ['researchgate', 'ResearchGate'], ['orcid', 'ORCID'], ['scopus', 'Scopus'], ['web_of_science', 'Web of Science'], ['linkedin', 'LinkedIn'], ['github', 'GitHub'], ['ieee', 'IEEE Xplore']]
    .map(([key, label]) => ({ name: `social_links.${key}`, label, type: 'url' })),
];
export const AdminPeople = () => (
  <CrudPage type="people" Icon={Users} cards title="People" noun="Person" fields={PEOPLE_FIELDS} tabs={PEOPLE_TABS} allTab={false} searchIn={['name', 'title', 'email']} sort={byDisplayOrder}
    render={(p) => <Row image={p.image || ''} title={p.name}>{[p.title, p.period, p.current_position || p.email].filter(Boolean).join(', ')}</Row>} />
);

const is = (type) => (f) => f.publication_type === type;
export const AdminPublications = () => {
  const areas = useAreaNames();
  const months = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'Jun.', 'Jul.', 'Aug.', 'Sep.', 'Oct.', 'Nov.', 'Dec.'];
  const fields = [
    { name: 'title', label: 'Title', required: true, wide: true },
    { name: 'authors', label: 'Authors', type: 'list', required: true, wide: true, hint: 'Separate with commas.' },
    { name: 'publication_type', label: 'Type', type: 'select', initial: 'journal', options: [['journal', 'Journal Article'], ['conference', 'Conference Proceedings'], ['book_chapter', 'Book Chapter']] },
    { name: 'journal_name', label: 'Journal name', required: true, show: is('journal') },
    { name: 'conference_name', label: 'Conference name', required: true, show: is('conference') },
    { name: 'book_title', label: 'Book title', required: true, show: is('book_chapter') },
    { name: 'edition', label: 'Edition', show: is('book_chapter') }, { name: 'editor', label: 'Editors', type: 'list', show: is('book_chapter'), hint: 'Separate with commas.' }, { name: 'publisher', label: 'Publisher', show: is('book_chapter') },
    { name: 'location', label: 'Location', show: (f) => f.publication_type !== 'journal' },
    { name: 'volume', label: 'Volume' }, { name: 'issue', label: 'Issue' }, { name: 'pages', label: 'Pages' },
    { name: 'month', label: 'Month', type: 'select', options: [['', 'Not set'], ...months.map((m) => [m, m])] },
    { name: 'year', label: 'Year', type: 'number', required: true, initial: thisYear }, { name: 'citations', label: 'Citations', type: 'number', initial: 0 },
    { name: 'link', label: 'Publication link', type: 'url', wide: true }, { name: 'keywords', label: 'Keywords', type: 'list', wide: true, hint: 'Separate with commas.' },
    { name: 'research_areas', label: 'Research areas', type: 'multi', options: areas }, { name: 'is_open_access', label: 'Open Access', type: 'checkbox' },
  ];
  return <CrudPage type="publications" Icon={FileText} title="Publications" noun="Publication" fields={fields} tabField="publication_type" tabs={[{ id: 'journal', name: 'Journal' }, { id: 'conference', name: 'Conference' }, { id: 'book_chapter', name: 'Book Chapter' }]}
    searchIn={['title', 'authors', 'journal_name', 'conference_name', 'book_title', 'keywords']} sort={(a, b) => (b.year || 0) - (a.year || 0) || new Date(b.created_at || 0) - new Date(a.created_at || 0)}
    render={(p) => <Row title={p.title}><Citation pub={p} /></Row>} rowActions={(p) => p.link && <View href={p.link} />} />;
};

export const AdminProjects = () => {
  const { settings } = useData();
  const areas = useAreaNames();
  const fields = [
    { name: 'name', label: 'Project name', required: true, wide: true }, { name: 'description', label: 'Description', type: 'textarea', required: true },
    { name: 'status', label: 'Status', type: 'select', initial: 'ongoing', options: [['ongoing', 'Ongoing'], ['completed', 'Completed']] },
    { name: 'research_area', label: 'Research area', type: 'select', options: [['', 'Not set'], ...areas.map((a) => [a, a])] },
    { name: 'start_date', label: 'Start date', type: 'date' }, { name: 'end_date', label: 'End date', type: 'date' },
    { name: 'team_leader', label: 'Team leader' }, { name: 'total_members', label: 'Total members', type: 'number' },
    { name: 'team_members', label: 'Team members', type: 'list', wide: true, hint: 'Separate with commas.' },
    { name: 'funded_by', label: 'Funded by' }, { name: 'funding_amount', label: 'Funding amount', type: 'number' },
    { name: 'currency', label: 'Currency', type: 'select', initial: 'BDT', options: ['BDT', 'USD', 'EUR', 'GBP'].map((c) => [c, c]) },
    { name: 'project_link', label: 'Project link', type: 'url' }, { name: 'image', label: 'Photo', type: 'image' },
  ];
  return <CrudPage type="projects" Icon={FolderOpen} title="Projects" noun="Project" fields={fields} tabField="status" tabs={[{ id: 'ongoing', name: 'Ongoing' }, { id: 'completed', name: 'Completed' }]} searchIn={['name', 'description', 'research_area']}
    sort={(a, b) => new Date(b.start_date || 0) - new Date(a.start_date || 0)} render={(p) => <Row image={p.image || ''} title={p.name}>{projectDate(p, settings)}{p.funded_by && `, funded by ${p.funded_by}`}</Row>} />;
};

const ACHIEVEMENT_TABS = [{ id: 'award', name: 'Awards' }, { id: 'funding', name: 'Funding' }, { id: 'recognition', name: 'Recognition' }];
const ACHIEVEMENT_FIELDS = [
  { name: 'name', label: 'Name', required: true, wide: true }, { name: 'description', label: 'Description', type: 'textarea', required: true },
  { name: 'category', label: 'Category', type: 'select', initial: 'award', options: [['award', 'Award'], ['funding', 'Funding'], ['recognition', 'Recognition']] },
  { name: 'year', label: 'Year', type: 'number', required: true, initial: thisYear }, { name: 'organization', label: 'Organization' }, { name: 'recipient', label: 'Recipient' },
  { name: 'amount', label: 'Amount' }, { name: 'is_featured', label: 'Featured', type: 'checkbox' },
];
export const AdminAchievements = () => (
  <CrudPage type="achievements" Icon={Award} title="Achievements" noun="Achievement" fields={ACHIEVEMENT_FIELDS} tabs={ACHIEVEMENT_TABS} searchIn={['name', 'description', 'recipient']} sort={(a, b) => (b.year || 0) - (a.year || 0)}
    render={(a) => <Row title={a.name} badges={a.is_featured && <FeaturedBadge />}>{a.year}, {a.description}</Row>} />
);

const isEvent = (f) => f.category !== 'news';
const NEWS_FIELDS = [
  { name: 'title', label: 'Title', required: true, wide: true }, { name: 'author', label: 'Author', required: true },
  { name: 'category', label: 'Category', type: 'select', initial: 'news', options: [['news', 'News'], ['events', 'Events'], ['upcoming_events', 'Upcoming Events']] },
  { name: 'published_date', label: 'Published date', type: 'datetime' }, { name: 'status', label: 'Status', type: 'select', initial: 'published', options: STATUS },
  { name: 'excerpt', label: 'Short summary', type: 'textarea', rows: 3 }, { name: 'content', label: 'Content', type: 'richtext', required: true },
  { name: 'image', label: 'Cover image', type: 'image' }, { name: 'image_alt', label: 'Cover image description' },
  { name: 'tags', label: 'Tags', type: 'list', hint: 'Separate with commas.' }, { name: 'seo_keywords', label: 'SEO keywords' },
  { name: 'google_calendar_link', label: 'Google Calendar link', type: 'url', show: isEvent }, { name: 'is_featured', label: 'Featured', type: 'checkbox' },
];
export const AdminNews = () => (
  <CrudPage type="news" Icon={Calendar} title="News & Events" noun="Article" loadFull fields={NEWS_FIELDS} tabs={[{ id: 'news', name: 'News' }, { id: 'events', name: 'Events' }, { id: 'upcoming_events', name: 'Upcoming' }]} searchIn={['title', 'author', 'excerpt', 'tags']} sort={newestFirst}
    render={(n) => <Row image={n.image || ''} title={n.title} badges={<><StatusBadge status={n.status} /><CategoryBadge category={n.category} />{n.is_featured && <FeaturedBadge />}</>}>{formatDate(n.published_date)}, {n.author}</Row>}
    rowActions={(n) => n.status === 'published' && <View href={newsUrl(n)} />} />
);

const SUBJECTS = ['Power System Analysis', 'Power Electronics', 'Renewable Energy Integration', 'Smart Grid Technologies', 'Energy Storage Systems', 'Power System Protection', 'Electrical Machines', 'Control Systems', 'Microgrids & Distributed Energy', 'Grid Optimization & Stability', 'Cybersecurity for Power Systems', 'Power System Automation'];
const NOTE_FIELDS = [
  { name: 'title', label: 'Title', required: true, wide: true }, { name: 'author', label: 'Author', required: true },
  { name: 'subject', label: 'Subject', type: 'select', initial: SUBJECTS[0], options: SUBJECTS.map((s) => [s, s]) },
  { name: 'published_date', label: 'Published date', type: 'datetime' }, { name: 'status', label: 'Status', type: 'select', initial: 'published', options: STATUS },
  { name: 'excerpt', label: 'Short summary', type: 'textarea', rows: 3 }, { name: 'content', label: 'Content', type: 'richtext', required: true },
  { name: 'featured_image', label: 'Cover image', type: 'image' }, { name: 'tags', label: 'Tags', type: 'list', hint: 'Separate with commas.' }, { name: 'is_pinned', label: 'Pin to top', type: 'checkbox' },
];
export const AdminNotes = () => (
  <CrudPage type="notes" Icon={BookOpen} title="Student Notes" noun="Note" fields={NOTE_FIELDS} tabField="status" tabs={[{ id: 'published', name: 'Published' }, { id: 'draft', name: 'Drafts' }]} searchIn={['title', 'author', 'subject', 'excerpt']} sort={newestFirst}
    render={(n) => <Row image={n.featured_image || ''} title={n.title} badges={<><StatusBadge status={n.status} />{n.is_pinned && <span className="chip bg-sun-400 text-primary-950">Pinned</span>}</>}>{n.subject}, {n.author}, {formatDate(n.published_date)}</Row>}
    rowActions={(n) => n.status === 'published' && <View href={noteUrl(n)} />} />
);

const ORDER = { name: 'display_order', label: 'Display order', type: 'number', hint: 'Lower numbers come first.' };
const AREA_FIELDS = [
  { name: 'title', label: 'Title', required: true, wide: true }, { name: 'image', label: 'Photo', type: 'image' },
  { name: 'description', label: 'Short description', type: 'textarea', rows: 2, required: true }, { name: 'detailed_description', label: 'Summary for the list page', type: 'textarea', rows: 3 }, { name: 'research_overview', label: 'Overview', type: 'textarea', rows: 6 },
  { name: 'research_objectives', label: 'Objectives', type: 'lines', hint: 'One per line.' }, { name: 'key_applications', label: 'Key applications', type: 'lines', hint: 'One per line.' }, ORDER,
];
export const AdminResearchAreas = () => (
  <CrudPage type="researchAreas" Icon={Microscope} cards title="Research Areas" noun="Research area" fields={AREA_FIELDS} searchIn={['title', 'description']} sort={byOrder}
    render={(a) => <Row image={a.image || ''} title={a.title}>{a.description}</Row>} rowActions={(a) => <View href={areaUrl(a)} />} />
);

const SLIDE_FIELDS = [{ name: 'title', label: 'Title', required: true }, { name: 'description', label: 'Caption' }, { name: 'image', label: 'Photo', type: 'image', required: true }, ORDER];
export const AdminSlides = () => (
  <CrudPage type="homeSlides" Icon={GalleryHorizontal} cards title="Home Slides" noun="Slide" fields={SLIDE_FIELDS} searchIn={['title', 'description']} sort={byOrder} render={(s) => <Row image={s.image || ''} title={s.title}>{s.description}</Row>} />
);

const PHOTO_FIELDS = [{ name: 'title', label: 'Title', required: true }, { name: 'category', label: 'Category', placeholder: 'Research Activities' }, { name: 'url', label: 'Photo', type: 'image', required: true }, ORDER];
export const AdminGallery = () => (
  <CrudPage type="photoGallery" Icon={Images} cards title="Photo Gallery" noun="Photo" fields={PHOTO_FIELDS} searchIn={['title', 'category']} sort={byOrder} render={(p) => <Row image={p.url || ''} title={p.title}>{p.category}</Row>} />
);

const POSITION_TYPES = ['Research Assistant', 'Thesis Student', 'Internship', 'PhD', 'Postdoc', 'Volunteer', 'Collaboration'];
const POSITION_FIELDS = [
  { name: 'title', label: 'Title', required: true, wide: true }, { name: 'type', label: 'Type', type: 'select', initial: POSITION_TYPES[0], options: POSITION_TYPES.map((t) => [t, t]) },
  { name: 'status', label: 'Status', type: 'select', initial: 'open', options: [['open', 'Open'], ['closed', 'Closed']] }, { name: 'description', label: 'Description', type: 'textarea', rows: 6, required: true },
  { name: 'requirements', label: 'Requirements', type: 'lines', hint: 'One per line.' }, { name: 'deadline', label: 'Deadline', type: 'date', hint: 'It disappears from the website after this day.' }, { name: 'apply_link', label: 'Application form link', type: 'url', hint: 'Leave empty to receive applications by email.' },
];
export const AdminPositions = () => (
  <CrudPage type="positions" Icon={Briefcase} title="Open Positions" noun="Position" fields={POSITION_FIELDS} tabField="status" tabs={[{ id: 'open', name: 'Open' }, { id: 'closed', name: 'Closed' }]} searchIn={['title', 'type']} sort={(a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)}
    render={(p) => <Row title={p.title}>{p.type}{p.deadline && `, deadline ${formatDay(p.deadline)}`}</Row>} rowActions={() => <View href="/join" />} />
);
