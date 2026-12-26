import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Banknote, Calendar, CheckCircle, Clock, ExternalLink, Landmark, Microscope, UserRound, Users } from 'lucide-react';
import { useCollection, useData } from '@/contexts/DataContext';
import ArticleLayout from '@/components/ArticleLayout';
import { Empty, LoadFailed, Loading } from '@/components/common';
import { areaUrl, cn, findByLink, projectUrl } from '@/lib/utils';
import { projectData } from '@/data/seo';
import usePageTitle from '@/lib/usePageTitle';
import { projectDate } from './Projects';

const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const known = (value) => (value && !/^(n\/?a|none|-)$/i.test(String(value).trim()) ? value : null);

function Facts({ project, area, settings }) {
  const members = [].concat(project.team_members || []).filter((m) => typeof m === 'string' && m.trim());
  const amount = Number(project.funding_amount);
  const rows = [
    [Calendar, 'Duration', projectDate(project, settings)],
    [Microscope, 'Research area', area ? <Link className="text-primary-700 underline-offset-4 hover:underline" to={areaUrl(area)}>{area.title}</Link> : known(project.research_area)],
    [UserRound, 'Team leader', known(project.team_leader)],
    [Users, 'Team', members.length ? members.join(', ') : Number(project.total_members) > 0 && `${project.total_members} members`],
    [Landmark, 'Funded by', known(project.funded_by)],
    [Banknote, 'Funding', amount > 0 && `${project.currency || 'BDT'} ${amount.toLocaleString('en-US')}`],
  ].filter(([, , value]) => value);
  if (rows.length < 2 && !project.project_link) return null; // the duration is already under the title
  return (
    <section aria-label="Project details" className="mb-10 rounded-3xl bg-primary-50 p-5 sm:p-7">
      <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">{rows.map(([Icon, name, value]) => (
        <div key={name} className="flex gap-3.5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary-950 text-sun-400"><Icon className="h-5 w-5" aria-hidden="true" /></span>
          <div className="min-w-0"><dt className="text-sm text-gray-600">{name}</dt><dd className="font-semibold leading-snug text-primary-950">{value}</dd></div>
        </div>
      ))}</dl>
      {project.project_link && <a href={project.project_link} target="_blank" rel="noopener noreferrer" className="btn-primary mt-6">Visit project website<ExternalLink className="h-4 w-4" /></a>}
    </section>
  );
}

export default function ProjectDetail() {
  const { slug } = useParams();
  const { fetchItem, settings } = useData();
  const { items: projects, loading, failed, reload } = useCollection('projects');
  const { items: areas } = useCollection('researchAreas');
  // The list has everything except the article, which is fetched on its own.
  const listed = findByLink(projects, slug);
  const id = listed?.id;
  const [{ item, state }, setResult] = useState({ item: null, state: 'loading' });
  const load = useCallback(() => {
    if (!id) return undefined;
    let current = true;
    setResult({ item: null, state: 'loading' });
    fetchItem('projects', id)
      .then((found) => current && setResult({ item: found, state: found ? 'ready' : 'missing' }))
      .catch(() => current && setResult({ item: null, state: 'failed' }));
    return () => { current = false; };
  }, [fetchItem, id]);
  useEffect(() => load(), [load]);
  usePageTitle(item?.name || 'Project', item ? { description: item.description, image: item.image, type: 'article', data: projectData(item, window.location.origin + projectUrl(item), window.location.origin) } : { hidden: state === 'missing' || (!loading && !id) });

  if (failed) return <div className="pt-28"><LoadFailed onRetry={reload} /></div>;
  if (loading || (id && state === 'loading')) return <div className="min-h-screen pt-28"><Loading text="Loading project..." /></div>;
  if (state === 'failed') return <div className="pt-28"><LoadFailed onRetry={load} /></div>;
  if (!item) return <div className="pt-28"><Empty title="Project not found"><p>It may have been moved or removed.</p><Link to="/projects" className="btn-primary">Back to Projects</Link></Empty></div>;

  const done = item.status === 'completed';
  const StatusIcon = done ? CheckCircle : Clock;
  const area = areas.find((a) => a.title === item.research_area);
  const written = /<(img|iframe|video|table)|[^\s<>][^<>]*(?=<|$)/i.test((item.content || '').replace(/<(?!img|iframe|video|table)[^>]*>/gi, '').trim());
  // Until an article is written, the description is the text of the page.
  const article = { title: item.name, author: known(item.team_leader), published_date: item.start_date, excerpt: written ? item.description : '', content: written ? item.content : (item.description || '').split(/\n+/).filter((t) => t.trim()).map((t) => `<p>${escape(t.trim())}</p>`).join('') };
  const others = projects.filter((p) => p.id !== item.id);
  const related = [...others.filter((p) => p.research_area && p.research_area === item.research_area), ...others.filter((p) => !p.research_area || p.research_area !== item.research_area)]
    .slice(0, 3).map((p) => ({ id: p.id, to: projectUrl(p), image: p.image, title: p.name, detail: projectDate(p, settings) }));
  return (
    <ArticleLayout item={article} image={item.image} imageAlt={item.name} back={{ to: '/projects', label: 'Back to Projects' }} related={related} relatedTitle="Other Projects" what="project"
      badges={<span className={cn('chip px-3 py-1.5 text-sm capitalize', done ? 'bg-primary-600 text-white' : 'bg-sun-400 text-primary-950')}><StatusIcon className="h-4 w-4" />{item.status}</span>}
      meta={<span className="flex items-center gap-2"><Calendar className="h-4 w-4" />{projectDate(item, settings)}</span>}
      facts={<Facts project={item} area={area} settings={settings} />} />
  );
}
