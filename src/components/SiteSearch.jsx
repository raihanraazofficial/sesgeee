import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { useCollection } from '@/contexts/DataContext';
import { areaUrl, cn, newsUrl } from '@/lib/utils';
import Modal from './Modal';

const PAGES = [['People', '/people'], ['Research Areas', '/research'], ['Publications', '/publications'], ['Projects', '/projects'], ['Achievements', '/achievements'], ['News & Events', '/news'], ['Join Us', '/join'], ['Photo Gallery', '/gallery'], ['Verify a certificate', '/verify'], ['Contact', '/contact']]
  .map(([title, to]) => ({ kind: 'Page', title, to, text: '' }));
const words = (...v) => v.flat().filter(Boolean).join(' ');

function Results({ onClose }) {
  const navigate = useNavigate();
  const people = useCollection('people').items, areas = useCollection('researchAreas').items, publications = useCollection('publications').items;
  const projects = useCollection('projects').items, news = useCollection('news').items, positions = useCollection('positions').items;
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const list = useRef(null);

  const index = useMemo(() => [
    ...PAGES,
    ...areas.map((a) => ({ kind: 'Research area', title: a.title, to: areaUrl(a), text: words(a.description, a.key_applications) })),
    ...people.map((p) => ({ kind: 'Person', title: p.name, to: `/people?group=${p.category}`, text: words(p.title, p.research_interests, p.bio) })),
    ...publications.map((p) => ({ kind: 'Publication', title: p.title, to: `/publications?q=${encodeURIComponent(p.title)}`, text: words(p.authors, p.keywords, p.journal_name, p.conference_name, p.book_title) })),
    ...projects.map((p) => ({ kind: 'Project', title: p.name, to: `/projects?q=${encodeURIComponent(p.name)}`, text: words(p.description, p.research_area) })),
    ...news.filter((n) => n.status === 'published').map((n) => ({ kind: 'News', title: n.title, to: newsUrl(n), text: words(n.excerpt, n.tags, n.author) })),
    ...positions.filter((p) => p.status === 'open').map((p) => ({ kind: 'Opening', title: p.title, to: '/join', text: words(p.description) })),
  ], [people, areas, publications, projects, news, positions]);

  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const found = terms.length === 0 ? PAGES : index
    .filter((i) => { const all = `${i.title} ${i.text}`.toLowerCase(); return terms.every((t) => all.includes(t)); })
    .sort((a, b) => Number(terms.every((t) => b.title?.toLowerCase().includes(t))) - Number(terms.every((t) => a.title?.toLowerCase().includes(t))))
    .slice(0, 12);

  useEffect(() => setActive(0), [query]);
  useEffect(() => { list.current?.children[active]?.scrollIntoView({ block: 'nearest' }); }, [active]);
  const open = (item) => { onClose(); navigate(item.to); };
  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(i + 1, found.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    if (e.key === 'Enter' && found[active]) { e.preventDefault(); open(found[active]); }
  };
  return (
    <div className="p-4 sm:p-5">
      <div className="relative"><Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" />
        <input autoFocus role="combobox" aria-expanded="true" aria-controls="site-results" aria-activedescendant={found[active] ? `result-${active}` : undefined} aria-label="Search the site" className="field !py-3.5 !pl-12 !text-lg" placeholder="Person, paper, project or news" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={onKeyDown} /></div>
      <ul id="site-results" role="listbox" aria-label="Results" ref={list} className="mt-3 max-h-[55vh] overflow-y-auto">
        {found.map((item, i) => (
          <li key={item.kind + item.to + item.title} id={`result-${i}`} role="option" aria-selected={i === active} onMouseMove={() => setActive(i)} onClick={() => open(item)} className={cn('flex cursor-pointer items-center gap-4 rounded-xl px-4 py-3', i === active && 'bg-primary-600 text-white')}>
            <span className="min-w-0 flex-1"><span className={cn('line-clamp-2 font-semibold leading-snug', i !== active && 'text-primary-950')}>{item.title}</span><span className={cn('text-sm', i === active ? 'text-primary-100' : 'text-gray-600')}>{item.kind}</span></span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </li>
        ))}
        {found.length === 0 && <li className="px-4 py-10 text-center text-gray-600">Nothing found for "{query}"</li>}
      </ul>
    </div>
  );
}

export default function SiteSearch() {
  const [open, setOpen] = useState(false);
  const button = useRef(null);
  useEffect(() => {
    const onKey = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && button.current.offsetParent) { e.preventDefault(); setOpen(true); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <>
      <button ref={button} className="icon-btn" aria-label="Search the site" title="Search (Ctrl+K)" onClick={() => setOpen(true)}><Search className="h-5 w-5" /></button>
      {open && <Modal title="Search" onClose={() => setOpen(false)}><Results onClose={() => setOpen(false)} /></Modal>}
    </>
  );
}
