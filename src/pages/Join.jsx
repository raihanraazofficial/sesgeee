import React from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, CalendarClock, ExternalLink, Mail } from 'lucide-react';
import { useCollection } from '@/contexts/DataContext';
import { Empty, Loaded, PageHeader, Reveal } from '@/components/common';
import { areaUrl, byOrder, formatDay } from '@/lib/utils';

const EMAIL = 'sesg.eee@bracu.ac.bd';
const today = () => new Date().toISOString().slice(0, 10);

export default function Join() {
  const state = useCollection('positions');
  const { items: areas } = useCollection('researchAreas');
  const open = state.items.filter((p) => p.status === 'open' && (!p.deadline || p.deadline.slice(0, 10) >= today()))
    .sort((a, b) => (a.deadline || '9').localeCompare(b.deadline || '9'));
  return (
    <>
      <PageHeader title="Join Us" model="join"><p>Work with SESG as a researcher, student, intern or partner.</p></PageHeader>
      <section className="shell py-16">
        <h2 className="mb-8 text-3xl font-bold">Open positions</h2>
        <Loaded state={state} loadingText="Loading openings..." isEmpty={!open.length} empty={(
          <div className="rounded-2xl bg-primary-50"><Empty icon={Briefcase} title="No positions are open right now">
            <p>You can still write to us. Say which research area interests you and attach your CV.</p>
            <a className="btn-primary" href={`mailto:${EMAIL}?subject=${encodeURIComponent('Joining SESG')}`}><Mail className="h-4 w-4" />Email us</a>
          </Empty></div>
        )}>
          <div className="space-y-6">{open.map((p) => (
            <Reveal key={p.id}><article className="card grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_auto]">
              <div>
                <p className="mb-2 flex flex-wrap items-center gap-3 text-sm"><span className="chip bg-primary-600 text-white">{p.type}</span>{p.deadline && <span className="flex items-center gap-1.5 font-medium text-gray-800"><CalendarClock className="h-4 w-4 text-primary-500" />Apply by {formatDay(p.deadline)}</span>}</p>
                <h3 className="text-2xl font-bold">{p.title}</h3>
                <p className="mt-3 max-w-3xl whitespace-pre-line leading-relaxed">{p.description}</p>
                {p.requirements?.length > 0 && <><h4 className="mt-5 font-semibold">What you need</h4><ul className="mt-2 list-disc space-y-1 pl-5 marker:text-primary-500">{p.requirements.map((r) => <li key={r}>{r}</li>)}</ul></>}
              </div>
              <div className="self-center">{p.apply_link
                ? <a className="btn-sun" href={p.apply_link} target="_blank" rel="noopener noreferrer">Apply<ExternalLink className="h-4 w-4" /></a>
                : <a className="btn-sun" href={`mailto:${EMAIL}?subject=${encodeURIComponent(`Application: ${p.title}`)}`}><Mail className="h-4 w-4" />Apply by email</a>}</div>
            </article></Reveal>))}</div>
        </Loaded>
        <h2 className="mb-5 mt-16 text-2xl font-bold">Find your research area</h2>
        <ul className="grid gap-x-10 sm:grid-cols-2">{[...areas].sort(byOrder).map((a) => <li key={a.id} className="border-t border-gray-200"><Link to={areaUrl(a)} className="block py-4 font-semibold text-primary-950 hover:text-primary-600">{a.title}<span className="mt-0.5 block text-sm font-normal text-gray-600">{a.description}</span></Link></li>)}</ul>
      </section>
    </>
  );
}
