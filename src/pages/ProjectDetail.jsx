import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { Banknote, Calendar, CheckCircle, Clock, Landmark, Microscope, UserRound, Users } from 'lucide-react';
import { useCollection, useData } from '@/contexts/DataContext';
import ArticleLayout from '@/components/ArticleLayout';
import Facts from '@/components/Facts';
import { Empty, LoadFailed, Loading } from '@/components/common';
import { areaUrl, cn, projectUrl } from '@/lib/utils';
import { known, storyOf, useStory } from '@/lib/story';
import { projectData } from '@/data/seo';
import usePageTitle from '@/lib/usePageTitle';
import { projectDate } from './Projects';

export default function ProjectDetail() {
  const { slug } = useParams();
  const { settings } = useData();
  const { item, items: projects, loading, failed, missing, retry } = useStory('projects', slug);
  const { items: areas } = useCollection('researchAreas');
  usePageTitle(item?.name || 'Project', item ? { description: item.description, image: item.image, type: 'article', data: projectData(item, window.location.origin + projectUrl(item), window.location.origin) } : { hidden: missing });

  if (failed) return <div className="pt-28"><LoadFailed onRetry={retry} /></div>;
  if (loading) return <div className="min-h-screen pt-28"><Loading text="Loading project..." /></div>;
  if (!item) return <div className="pt-28"><Empty title="Project not found"><p>It may have been moved or removed.</p><Link to="/projects" className="btn-primary">Back to Projects</Link></Empty></div>;

  const done = item.status === 'completed';
  const StatusIcon = done ? CheckCircle : Clock;
  const area = areas.find((a) => a.title === item.research_area);
  const members = [].concat(item.team_members || []).filter((m) => typeof m === 'string' && m.trim());
  const amount = Number(item.funding_amount);
  const facts = [
    [Calendar, 'Duration', projectDate(item, settings)],
    [Microscope, 'Research area', area ? <Link className="text-primary-700 underline-offset-4 hover:underline" to={areaUrl(area)}>{area.title}</Link> : known(item.research_area)],
    [UserRound, 'Team leader', known(item.team_leader)],
    [Users, 'Team', members.length ? members.join(', ') : Number(item.total_members) > 0 && `${item.total_members} members`],
    [Landmark, 'Funded by', known(item.funded_by)],
    [Banknote, 'Funding', amount > 0 && `${item.currency || 'BDT'} ${amount.toLocaleString('en-US')}`],
  ];
  const others = projects.filter((p) => p.id !== item.id);
  const related = [...others.filter((p) => p.research_area && p.research_area === item.research_area), ...others.filter((p) => !p.research_area || p.research_area !== item.research_area)]
    .slice(0, 3).map((p) => ({ id: p.id, to: projectUrl(p), image: p.image, title: p.name, detail: projectDate(p, settings) }));
  return (
    <ArticleLayout item={{ title: item.name, author: known(item.team_leader), published_date: item.start_date, ...storyOf(item) }} image={item.image} imageAlt={item.name} back={{ to: '/projects', label: 'Back to Projects' }} related={related} relatedTitle="Other Projects" what="project"
      badges={<span className={cn('chip px-3 py-1.5 text-sm capitalize', done ? 'bg-primary-600 text-white' : 'bg-sun-400 text-primary-950')}><StatusIcon className="h-4 w-4" />{item.status}</span>}
      meta={<span className="flex items-center gap-2"><Calendar className="h-4 w-4" />{projectDate(item, settings)}</span>}
      facts={<Facts label="Project details" rows={facts} link={item.project_link} linkText="Visit project website" />} />
  );
}
