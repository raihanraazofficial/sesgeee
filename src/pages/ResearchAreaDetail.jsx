import React from 'react';
import Hexagons from '@/components/Hexagons';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useCollection, useData } from '@/contexts/DataContext';
import { Empty, Img, Loading, PageHeader, Reveal } from '@/components/common';
import { areaUrl, byOrder, findArea, projectUrl } from '@/lib/utils';
import { projectDate } from './Projects';

const MODELS = { 1: 'communication', 2: 'microgrid', 3: 'renewables', 4: 'transmission', 5: 'storage', 6: 'automation', 7: 'security' };

export default function ResearchAreaDetail() {
  const { areaId } = useParams();
  const { settings } = useData();
  const { items: areas, loading } = useCollection('researchAreas');
  const { items: projects } = useCollection('projects');
  const area = findArea(areas, areaId);

  if (!area) {
    return <div className="pt-28">{loading ? <Loading text="Loading research area..." /> : (
      <Empty title="Research Area Not Found"><p>The requested research area could not be found.</p><Link to="/research" className="btn-primary">Back to Research Areas</Link></Empty>
    )}</div>;
  }
  const work = projects.filter((p) => p.research_area === area.title);
  const others = areas.filter((a) => a.id !== area.id).sort(byOrder);
  return (
    <>
      <PageHeader title={area.title} seo={{ description: `${area.description || ''} Research by SESG, BRAC University.`, image: area.image }} model={MODELS[area.id] || 'hub'}><p>{area.description}</p></PageHeader>
      <div className="shell py-10">
        <Link to="/research" className="text-link py-2"><ArrowLeft className="h-4 w-4" />Back to Research Areas</Link>
        <Reveal className="mt-8 grid items-center gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <div><h2 className="mb-5 text-3xl font-bold">Overview</h2>
            <p className="text-lg leading-[1.8]">{area.research_overview || area.detailed_description || area.description}</p>
            {area.research_overview && area.detailed_description && <p className="mt-4 text-lg leading-[1.8]">{area.detailed_description}</p>}
          </div>
          <Img size={1200} src={area.image} alt="" className="w-full rounded-3xl shadow-lift" />
        </Reveal>
      </div>
      {area.research_objectives?.length > 0 && (
        <section className="relative isolate mt-10 overflow-hidden bg-primary-950 py-16 text-white"><Hexagons behind /><div className="shell grid gap-8 lg:grid-cols-[1fr_2fr]">
          <h2 className="text-3xl font-bold text-white">Research objectives</h2>
          <ul className="grid gap-x-10 sm:grid-cols-2">{area.research_objectives.map((t) => <li key={t} className="border-t border-white/20 py-5 text-lg font-medium leading-snug">{t}</li>)}</ul>
        </div></section>
      )}
      {area.key_applications?.length > 0 && (
        <section className="shell py-16"><h2 className="mb-8 text-3xl font-bold">Where it is applied</h2>
          <ul className="grid gap-5 sm:grid-cols-2">{area.key_applications.map((t) => <li key={t} className="flex items-center gap-4 rounded-2xl bg-primary-50 p-5 text-lg font-semibold text-primary-950"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary-600 text-sun-400"><Check className="h-5 w-5" /></span>{t}</li>)}</ul></section>
      )}
      {work.length > 0 && (
        <section className="shell pb-16"><h2 className="mb-6 text-3xl font-bold">Projects in this area</h2>
          <ul className="divide-y divide-gray-200 border-y border-gray-200">{work.map((p) => <li key={p.id} className="py-5"><h3 className="text-lg font-semibold"><Link className="hover:text-primary-600" to={projectUrl(p)}>{p.name}</Link></h3><p className="mt-1 text-gray-600">{projectDate(p, settings)}</p></li>)}</ul></section>
      )}
      <section className="bg-gray-50 py-14"><div className="shell">
        <h2 className="mb-5 text-2xl font-bold">Other research areas</h2>
        <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">{others.map((a) => <li key={a.id} className="border-t border-gray-200"><Link className="flex items-center justify-between gap-3 py-4 font-semibold text-primary-950 hover:text-primary-600" to={areaUrl(a)}>{a.title}<ArrowRight className="h-4 w-4 shrink-0" /></Link></li>)}</ul>
      </div></section>
    </>
  );
}
