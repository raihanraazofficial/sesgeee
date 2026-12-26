import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, CalendarDays, ExternalLink, Newspaper, Star } from 'lucide-react';
import { HexBand } from '@/components/Hexagons';
import { useCollection, useData } from '@/contexts/DataContext';
import { Empty, FeaturedStories, FilterPanel, LazyFrame, Loaded, NewsCard, PageHeader, Pagination, Reveal, SectionTitle } from '@/components/common';
import { Select } from '@/components/ui/select';

const TABS = [{ id: 'all', name: 'All Categories' }, { id: 'news', name: 'News' }, { id: 'events', name: 'Events' }, { id: 'upcoming_events', name: 'Upcoming Events' }];
const HEADINGS = { all: 'News & Events', news: 'News', events: 'Events', upcoming_events: 'Upcoming Events' };
const date = (n) => new Date(n.published_date || 0);
const SORTS = {
  newest: ['Newest first', (a, b) => date(b) - date(a)],
  oldest: ['Oldest first', (a, b) => date(a) - date(b)],
  title: ['Title, A to Z', (a, b) => (a.title || '').localeCompare(b.title || '')],
};
const PER_PAGE = 6;

export default function News() {
  const state = useCollection('news');
  const { settings } = useData();
  const [params] = useSearchParams();
  const wanted = TABS.some((t) => t.id === params.get('show')) ? params.get('show') : 'all';
  const [tab, setTab] = useState(wanted);
  useEffect(() => setTab(wanted), [wanted]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const change = (setter) => (value) => { setter(value); setPage(1); };

  const { featured, rest } = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = state.items
      .filter((n) => n.status === 'published' && (tab === 'all' || n.category === tab))
      .filter((n) => !q || [n.title, n.excerpt, n.author, ...(n.tags || [])].some((v) => v?.toLowerCase().includes(q)))
      .sort(SORTS[sort][1]);
    return { featured: list.filter((n) => n.is_featured), rest: list.filter((n) => !n.is_featured) };
  }, [state.items, tab, search, sort]);

  const calendar = settings.google_calendar_url;
  return (
    <>
      <PageHeader title="News & Events" model="news" />
      <FilterPanel tabs={TABS.map((t) => ({ ...t, count: state.items.filter((i) => i.status === 'published' && (t.id === 'all' || i.category === t.id)).length }))} tab={tab} onTab={change(setTab)} search={search} onSearch={change(setSearch)} placeholder="Title, author or topic"
        onClear={search || tab !== 'all' ? () => { change(setSearch)(''); setTab('all'); } : null}>
        <Select label="Sort by" value={sort} onChange={change(setSort)} options={Object.entries(SORTS).map(([k, [name]]) => [k, name])} />
      </FilterPanel>
      <Loaded state={state} loadingText="Loading news & events..." isEmpty={!featured.length && !rest.length} empty={(
        <div className="shell py-14"><Empty icon={Calendar} title="No news or events found">
          <p>Try adjusting your search terms or filters.</p>
          {(search || tab !== 'all') && <button className="btn-primary" onClick={() => { setSearch(''); setTab('all'); }}>Show everything</button>}
        </Empty></div>
      )}>
        {featured.length > 0 && (
          <HexBand as="section"><div className="shell pb-20 pt-16"><SectionTitle icon={Star}>Featured {HEADINGS[tab]}</SectionTitle><FeaturedStories items={featured} /></div></HexBand>
        )}
        {rest.length > 0 && (
          <HexBand as="section" flip id="results" className="scroll-mt-20 bg-primary-100"><div className="shell py-20">
            <SectionTitle icon={Newspaper}>Latest {HEADINGS[tab]}</SectionTitle>
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">{rest.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((n, i) => <Reveal key={n.id} className="h-full" delay={(i % 3) * 0.06}><NewsCard item={n} /></Reveal>)}</div>
            <Pagination page={page} pages={Math.ceil(rest.length / PER_PAGE)} onChange={setPage} />
          </div></HexBand>
        )}
      </Loaded>
      {!state.loading && (tab === 'all' || tab === 'upcoming_events') && calendar && (
        <HexBand as="section"><div className="shell py-20">
          <SectionTitle icon={CalendarDays}>Upcoming Events Calendar</SectionTitle>
          <LazyFrame src={calendar} title="Upcoming Events Calendar" className="h-[440px] w-full rounded-3xl border border-gray-200 bg-white" />
          <p className="mt-5 text-right"><a href={calendar} target="_blank" rel="noopener noreferrer" className="text-link">View in Google Calendar<ExternalLink className="h-4 w-4" /></a></p>
        </div></HexBand>
      )}
    </>
  );
}
