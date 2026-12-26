import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, ExternalLink } from 'lucide-react';
import { HexBand } from '@/components/Hexagons';
import { useCollection, useData } from '@/contexts/DataContext';
import { Empty, FilterPanel, LazyFrame, LeadStory, Loaded, NewsCard, PageHeader, Pagination, Reveal } from '@/components/common';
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
      <HexBand><section className="shell py-14">
        <Loaded state={state} loadingText="Loading news & events..." isEmpty={!featured.length && !rest.length} empty={(
          <Empty icon={Calendar} title="No news or events found">
            <p>Try adjusting your search terms or filters.</p>
            {(search || tab !== 'all') && <button className="btn-primary" onClick={() => { setSearch(''); setTab('all'); }}>Show everything</button>}
          </Empty>
        )}>
          {featured.length > 0 && page === 1 && (
            <><h2 className="mb-6 text-2xl font-bold">Featured {HEADINGS[tab]}</h2>
              <div className="mb-16 space-y-8">{featured.map((n, i) => <Reveal key={n.id}><LeadStory item={n} flip={i % 2 === 1} /></Reveal>)}</div></>
          )}
          {rest.length > 0 && (
            <div id="results" className="scroll-mt-24">
              <h2 className="mb-6 text-2xl font-bold">Latest {HEADINGS[tab]}</h2>
              <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">{rest.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((n, i) => <Reveal key={n.id} delay={(i % 3) * 0.06}><NewsCard item={n} /></Reveal>)}</div>
              <Pagination page={page} pages={Math.ceil(rest.length / PER_PAGE)} onChange={setPage} />
            </div>
          )}
        </Loaded>
        {(tab === 'all' || tab === 'upcoming_events') && calendar && (
          <section className="mt-16">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-bold">Upcoming Events Calendar</h2>
              <a href={calendar} target="_blank" rel="noopener noreferrer" className="text-link">View in Google Calendar<ExternalLink className="h-4 w-4" /></a>
            </div>
            <LazyFrame src={calendar} title="Upcoming Events Calendar" className="h-[440px] w-full rounded-2xl border border-gray-200" />
          </section>
        )}
      </section></HexBand>
    </>
  );
}
