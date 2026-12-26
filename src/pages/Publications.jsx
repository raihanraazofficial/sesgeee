import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download, Search } from 'lucide-react';
import { HexBand } from '@/components/Hexagons';
import { useCollection } from '@/contexts/DataContext';
import { Empty, FilterPanel, Loaded, PageHeader, Pagination } from '@/components/common';
import { Select } from '@/components/ui/select';
import { listData, publicationData } from '@/data/seo';
import PublicationList from '@/components/PublicationList';
import { toBibtex } from '@/lib/bibtex';
import { download } from '@/lib/utils';

const TABS = [{ id: 'all', name: 'All Categories' }, { id: 'journal', name: 'Journal' }, { id: 'conference', name: 'Conference Proceedings' }, { id: 'book_chapter', name: 'Book Chapter' }];
const PER_PAGE = 10;
const text = (v) => (Array.isArray(v) ? v.join(', ') : v || '');

const compare = {
  year: (a, b) => (Number(a.year) || 0) - (Number(b.year) || 0) || new Date(a.created_at || 0) - new Date(b.created_at || 0),
  title: (a, b) => text(a.title).localeCompare(text(b.title)),
  citations: (a, b) => (Number(a.citations) || 0) - (Number(b.citations) || 0),
};

export default function Publications() {
  const state = useCollection('publications');
  const { items: areas } = useCollection('researchAreas');
  const initial = { search: '', type: 'all', year: 'all', area: 'all' };
  const [params] = useSearchParams();
  const linked = { ...initial, search: params.get('q') || '', area: params.get('area') || 'all' };
  const [filters, setFilters] = useState(linked);
  useEffect(() => { setFilters(linked); setPage(1); }, [params]); // eslint-disable-line
  const [sort, setSort] = useState('year-desc');
  const [page, setPage] = useState(1);
  const set = (key, value) => { setFilters((f) => ({ ...f, [key]: value })); setPage(1); };
  const filtering = Object.keys(initial).some((k) => filters[k] !== initial[k]);

  const { results, numbers } = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const [key, direction] = sort.split('-');
    const list = state.items.filter((p) => (
      (!q || [p.title, text(p.authors), p.journal_name, p.conference_name, p.book_title, text(p.keywords)].some((v) => text(v).toLowerCase().includes(q)))
      && (filters.type === 'all' || p.publication_type === filters.type)
      && (filters.year === 'all' || String(p.year) === filters.year)
      && (filters.area === 'all' || (p.research_areas || []).includes(filters.area))
    )).sort((a, b) => compare[key](a, b) * (direction === 'desc' ? -1 : 1));
    const counts = {}, map = {};
    list.forEach((p) => { counts[p.publication_type] = (counts[p.publication_type] || 0) + 1; map[p.id] = counts[p.publication_type]; });
    return { results: list, numbers: map };
  }, [state.items, filters, sort]);

  const years = [...new Set(state.items.map((p) => p.year).filter(Boolean))].sort((a, b) => b - a);
  const pages = Math.ceil(results.length / PER_PAGE);
  const shown = results.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <>
      <PageHeader title="Publications" model="publications" seo={state.items.length ? { data: listData(state.items.map(publicationData)) } : undefined} />
      <FilterPanel tabs={TABS.map((t) => ({ ...t, count: t.id === 'all' ? state.items.length : state.items.filter((i) => i.publication_type === t.id).length }))} tab={filters.type} onTab={(v) => set('type', v)}
        search={filters.search} onSearch={(v) => set('search', v)} placeholder="Author, title, journal or keyword" onClear={filtering ? () => { setFilters(initial); setPage(1); } : null}>
        <Select label="Year" value={filters.year} onChange={(v) => set('year', v)} active={filters.year !== 'all'} options={[['all', 'All years'], ...years.map((y) => [y, y])]} />
        <Select label="Research area" value={filters.area} onChange={(v) => set('area', v)} active={filters.area !== 'all'} options={[['all', 'All areas'], ...areas.map((a) => [a.title, a.title])]} />
        <Select label="Sort by" value={sort} onChange={(v) => { setSort(v); setPage(1); }} options={[['year-desc', 'Newest first'], ['year-asc', 'Oldest first'], ['title-asc', 'Title, A to Z'], ['title-desc', 'Title, Z to A'], ['citations-desc', 'Most cited'], ['citations-asc', 'Least cited']]} />
      </FilterPanel>
      <HexBand><section id="results" className="shell scroll-mt-20 py-10">
        <Loaded state={state} loadingText="Loading publications..." isEmpty={!results.length} empty={(
          <Empty icon={Search} title={filtering ? 'No Publications Found' : 'No Publications Available'}>
            <p>{filtering ? 'Try adjusting your search criteria or filters to find more publications.' : 'Our publication database is being updated. Meanwhile, please contact us for specific publication requests.'}</p>
            {filtering ? <button className="btn-primary" onClick={() => { setFilters(initial); setPage(1); }}>Clear All Filters</button> : <Link to="/contact" className="btn-primary">Contact for Publications</Link>}
          </Empty>
        )}>
          <h2 className="sr-only">List of publications</h2>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-gray-600" aria-live="polite">Showing {(page - 1) * PER_PAGE + 1}-{Math.min(page * PER_PAGE, results.length)} of {results.length} publications</p>
            <button className="btn-secondary" onClick={() => download('sesg-publications.bib', results.map(toBibtex).join('\n\n'), 'application/x-bibtex;charset=utf-8')}><Download className="h-4 w-4" />Export BibTeX</button></div>
          <PublicationList items={shown} numbers={numbers} />
          <Pagination page={page} pages={pages} onChange={setPage} />
        </Loaded>
      </section></HexBand>
    </>
  );
}
