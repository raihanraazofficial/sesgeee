import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, CircleCheck, FilePlus2, Newspaper, TriangleAlert, UserPlus } from 'lucide-react';
import { useCollection } from '@/contexts/DataContext';
import Backdrop from '@/components/three/Backdrop';
import { useScene } from '@/components/three/view';
import { CardContainer, CardItem } from '@/components/ui/3d-card';
import { formatDate } from '@/lib/utils';

const HEX = { clipPath: 'polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)' };
const greeting = () => { const h = new Date().getHours(); return h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
const nameOf = (i) => i.name || i.title || i.recipient_name || 'Untitled';
const empty = (v) => !v || !String(v).replace(/[.\s-]/g, '');

const SHORTCUTS = [['/admin/news?add=1', 'Write an article', Newspaper], ['/admin/publications?add=1', 'Add a publication', FilePlus2], ['/admin/people?add=1', 'Add a person', UserPlus], ['/admin/certificates?add=1', 'Issue a certificate', BadgeCheck]];

/** Things worth fixing, worked out from the content itself. */
const findProblems = ({ people, projects, achievements, news, notes, positions, publications }) => {
  const today = new Date().toISOString().slice(0, 10);
  const groups = [
    ['people', 'without a photo', people.filter((p) => !p.image)],
    ['people', 'with a placeholder link', people.filter((p) => Object.values(p.social_links || {}).some((l) => /^https?:\/\/(www\.)?gmail\.com\/?$/.test(l)))],
    ['projects', 'without a photo', projects.filter((p) => !p.image)],
    ['projects', 'still ongoing after the end date', projects.filter((p) => p.status === 'ongoing' && p.end_date && p.end_date.slice(0, 10) < today)],
    ['achievements', 'with no real text yet', achievements.filter((a) => empty(a.name) || empty(a.description))],
    ['news', 'saved as draft', news.filter((n) => n.status === 'draft')],
    ['news', 'upcoming, but the date has passed', news.filter((n) => n.category === 'upcoming_events' && (n.published_date || '').slice(0, 10) < today)],
    ['notes', 'saved as draft', notes.filter((n) => n.status === 'draft')],
    ['publications', 'without a link', publications.filter((p) => !p.link)],
    ['positions', 'open after the deadline', positions.filter((p) => p.status === 'open' && p.deadline && p.deadline.slice(0, 10) < today)],
  ];
  return groups.filter(([, , items]) => items.length).map(([path, text, items]) => ({ path, text, items }));
};

export default function Dashboard({ sections }) {
  useScene({ kind: 'model', model: 'research', full: true, height: 'h-full' }, []);
  // The section list never changes, so the hooks below always run in the same order.
  const data = Object.fromEntries(sections.map(([path, name, Icon, type]) => [path, { path, name, Icon, ...useCollection(type, { includeDrafts: true }) }])); // eslint-disable-line react-hooks/rules-of-hooks
  const all = Object.values(data);
  const main = ['publications', 'people', 'news', 'certificates'].map((k) => data[k]);
  const others = all.filter((s) => !main.includes(s));
  const waiting = all.some((s) => s.loading);
  const problems = waiting ? [] : findProblems(Object.fromEntries(all.map((s) => [s.path, s.items])));
  const recent = all.flatMap((s) => s.items.filter((i) => i.updated_at).map((i) => ({ ...s, id: i.id, title: nameOf(i), at: i.updated_at }))).sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 7);
  const count = (s) => (s.loading ? '...' : s.failed ? '?' : s.items.length);

  return (
    <div className="space-y-7">
      <section className="relative isolate overflow-hidden rounded-3xl bg-primary-950 text-white shadow-lift">
        <div className="absolute inset-0 -z-10 hidden md:block"><Backdrop /></div>
        <div className="enter max-w-2xl p-7 sm:p-10">
          <h1 className="text-3xl font-bold text-white sm:text-4xl">{greeting()}</h1>
          <p className="mt-2 text-lg text-primary-100">What would you like to update today?</p>
          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            {SHORTCUTS.map(([to, label, Icon], i) => <Link key={to} to={to} className={`btn justify-start !py-3.5 text-base transition hover:-translate-y-0.5 ${i ? 'border border-white/30 bg-primary-950/70 text-white hover:bg-primary-600' : 'bg-sun-400 text-primary-950 hover:bg-sun-300'}`}><Icon className="h-5 w-5" />{label}</Link>)}
          </div>
        </div>
      </section>

      <section aria-label="Main content" className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {main.map((s) => (
          <CardContainer key={s.path} containerClassName="h-full" strength={10}>
            <Link to={`/admin/${s.path}`} className="group flex h-full items-center justify-between rounded-3xl bg-white p-6 shadow-card transition-shadow hover:shadow-lift">
              <CardItem translateZ={36}><span className="block font-heading text-5xl font-bold tabular-nums text-primary-950">{count(s)}</span><span className="mt-1 block font-medium">{s.name}</span></CardItem>
              <CardItem translateZ={56}><span className="grid h-16 w-[4.6rem] place-items-center bg-primary-600 text-sun-400 transition-colors duration-300 group-hover:bg-sun-400 group-hover:text-primary-950" style={HEX}><s.Icon className="h-7 w-7" /></span></CardItem>
            </Link>
          </CardContainer>
        ))}
      </section>

      <section aria-label="Other content" className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl bg-gray-200 shadow-card sm:grid-cols-4 xl:grid-cols-7">
        {others.map((s) => <Link key={s.path} to={`/admin/${s.path}`} className="group bg-white p-5 transition-colors hover:bg-primary-50"><s.Icon className="h-5 w-5 text-primary-500" /><span className="mt-3 block font-heading text-2xl font-bold tabular-nums text-primary-950">{count(s)}</span><span className="text-sm">{s.name}</span></Link>)}
      </section>

      <div className="grid items-start gap-7 xl:grid-cols-[1.35fr_1fr]">
        <section className="rounded-3xl bg-white p-6 shadow-card">
          <h2 className="mb-3 text-xl font-bold">Recently changed</h2>
          <ul>{recent.map((r) => (
            <li key={r.path + r.id}><Link to={`/admin/${r.path}`} className="group -mx-3 flex items-center gap-4 rounded-xl px-3 py-3 hover:bg-primary-50">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary-50 text-primary-600 group-hover:bg-white"><r.Icon className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1"><span className="line-clamp-1 font-semibold text-primary-950">{r.title}</span><span className="text-sm text-gray-600">{r.name}, {formatDate(r.at)}</span></span>
              <ArrowRight className="h-4 w-4 shrink-0 text-primary-400 transition-transform group-hover:translate-x-1" />
            </Link></li>))}</ul>
        </section>
        <section className="rounded-3xl bg-white p-6 shadow-card">
          <h2 className="mb-3 text-xl font-bold">Needs attention</h2>
          {waiting ? <p className="py-4 text-gray-600">Checking the content...</p> : problems.length === 0 ? <p className="flex items-center gap-3 py-4"><CircleCheck className="h-6 w-6 text-primary-600" />Everything looks complete.</p> : (
            <ul>{problems.map((p) => (
              <li key={p.path + p.text}><Link to={`/admin/${p.path}`} className="-mx-3 flex gap-4 rounded-xl px-3 py-3 hover:bg-sun-50">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-sun-100 text-sun-800"><TriangleAlert className="h-5 w-5" /></span>
                <span className="min-w-0"><span className="block font-semibold text-primary-950">{data[p.path].name}: {p.items.length} {p.text}</span><span className="line-clamp-1 text-sm text-gray-600">{p.items.map(nameOf).join(', ')}</span></span>
              </Link></li>))}</ul>
          )}
        </section>
      </div>
    </div>
  );
}
