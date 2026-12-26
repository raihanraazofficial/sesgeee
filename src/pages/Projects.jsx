import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Calendar, CheckCircle, ClipboardList, Clock, FolderOpen } from 'lucide-react';
import { HexBand } from '@/components/Hexagons';
import { useCollection, useData } from '@/contexts/DataContext';
import { CardContainer } from '@/components/ui/3d-card';
import { Empty, FilterPanel, Img, Loaded, PageHeader, Reveal } from '@/components/common';
import { Select } from '@/components/ui/select';
import { cn, formatDay, projectUrl } from '@/lib/utils';

const TABS = [{ id: 'all', name: 'All Projects' }, { id: 'ongoing', name: 'Ongoing' }, { id: 'completed', name: 'Completed' }];
const FORMATS = {
  monthYear: (d) => formatDay(d, { day: undefined }),
  fullDate: (d) => formatDay(d),
  shortDate: (d) => new Date(d).toISOString().slice(0, 10),
};

export const projectDate = (project, settings) => {
  const { start_date: start, end_date: end, status } = project;
  if (settings.project_date_display === 'year') {
    const year = (status === 'completed' && end) || start;
    return year ? `Year: ${new Date(year).getUTCFullYear()}` : project.year ? `Year: ${project.year}` : 'Date not specified';
  }
  const format = FORMATS[settings.project_date_format] || FORMATS.monthYear;
  if (!start) return 'Date not specified';
  if (status === 'completed') return `${format(start)} - ${end ? format(end) : 'Completed'}`;
  return `${format(start)} - ${status === 'ongoing' ? 'Ongoing' : 'Present'}`;
};

const when = (p) => new Date(p.start_date || p.created_at || 0);
const SORTS = {
  latest: ['Latest first', (a, b) => when(b) - when(a)],
  oldest: ['Oldest first', (a, b) => when(a) - when(b)],
  name: ['Project name', (a, b) => (a.name || '').localeCompare(b.name || '')],
  category: ['Status', (a, b) => (b.status || '').localeCompare(a.status || '')],
  research_area: ['Research area', (a, b) => (a.research_area || '').localeCompare(b.research_area || '')],
};

export default function Projects() {
  const state = useCollection('projects');
  const { settings } = useData();
  const [tab, setTab] = useState('all');
  const [params] = useSearchParams();
  const [search, setSearch] = useState('');
  useEffect(() => setSearch(params.get('q') || ''), [params]);
  const [sort, setSort] = useState('latest');

  const projects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.items
      .filter((p) => (tab === 'all' || p.status === tab) && (!q || [p.name, p.description, p.research_area].some((v) => v?.toLowerCase().includes(q))))
      .sort(SORTS[sort][1]);
  }, [state.items, tab, search, sort]);

  return (
    <>
      <PageHeader title="Research Projects" model="projects" />
      <FilterPanel tabs={TABS.map((t) => ({ ...t, count: t.id === 'all' ? state.items.length : state.items.filter((i) => i.status === t.id).length }))} tab={tab} onTab={setTab} search={search} onSearch={setSearch} placeholder="Name, description or research area"
        onClear={search || tab !== 'all' ? () => { setSearch(''); setTab('all'); } : null}>
        <Select label="Sort by" value={sort} onChange={setSort} options={Object.entries(SORTS).map(([k, [name]]) => [k, name])} />
      </FilterPanel>
      <HexBand><section className="shell py-14">
        <Loaded state={state} loadingText="Loading projects..." isEmpty={!projects.length} empty={(
          <Empty icon={ClipboardList} title="No Projects Found">
            <p>{search || tab !== 'all' ? 'No projects match. Try another search or status.' : 'We are currently working on exciting new research projects. Check back soon for updates on our latest initiatives.'}</p>
            {search || tab !== 'all' ? <button className="btn-primary" onClick={() => { setSearch(''); setTab('all'); }}>View All Projects</button> : <Link to="/research" className="btn-primary">Explore Research Areas</Link>}
          </Empty>
        )}>
          <h2 className="sr-only">List of projects</h2>
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((p, i) => {
              const done = p.status === 'completed';
              const StatusIcon = done ? CheckCircle : Clock;
              return (
                <Reveal key={p.id} delay={(i % 3) * 0.07}>
                  <CardContainer containerClassName="h-full" strength={6}>
                    <Link to={projectUrl(p)} className="card group flex h-full flex-col overflow-hidden transition-shadow duration-300 hover:shadow-lift">
                      <div className="relative h-48 overflow-hidden bg-primary-100">
                        {p.image ? <Img src={p.image} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" /> : <FolderOpen className="absolute inset-0 m-auto h-14 w-14 text-primary-300" aria-hidden="true" />}
                        <span className={cn('chip absolute right-3 top-3 px-2.5 py-1 capitalize', done ? 'bg-primary-600 text-white' : 'bg-sun-400 text-primary-950')}><StatusIcon className="h-4 w-4" />{p.status || 'Unknown'}</span>
                      </div>
                      <div className="flex flex-1 flex-col p-5">
                        <h3 className="text-lg font-bold leading-snug group-hover:text-primary-600">{p.name || 'Untitled Project'}</h3>
                        <p className="mt-3 line-clamp-5 leading-relaxed text-gray-600">{p.description || 'No description available for this research project.'}</p>
                        <div className="mt-auto pt-5">
                          {p.team_leader && <p className="mb-1.5 text-sm text-gray-600">Led by {p.team_leader}</p>}
                          <p className="flex items-center gap-2 border-t border-gray-200 pt-4 text-sm font-medium"><Calendar className="h-4 w-4 text-primary-500" />{projectDate(p, settings)}</p>
                          <span className="btn-primary mt-4 w-full group-hover:bg-primary-800">View Project Details<ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" /></span>
                        </div>
                      </div>
                    </Link>
                  </CardContainer>
                </Reveal>
              );
            })}
          </div>
        </Loaded>
      </section></HexBand>
    </>
  );
}
