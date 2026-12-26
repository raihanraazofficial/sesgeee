import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Briefcase, ExternalLink, GraduationCap, Handshake, Mail, UserCheck, UserRound, Users } from 'lucide-react';
import { useCollection } from '@/contexts/DataContext';
import { listData, personData } from '@/data/seo';
import { BRAND_ICONS } from '@/data/brandIcons';
import { CardContainer, CardItem } from '@/components/ui/3d-card';
import { Empty, Img, Loaded, PageHeader, Reveal, Tabs } from '@/components/common';
import Modal from '@/components/Modal';
import PublicationList, { newestPublication } from '@/components/PublicationList';
import { isAuthor } from '@/lib/authors';
import { cn } from '@/lib/utils';

const CATEGORIES = [
  { id: 'advisors', name: 'Advisors', icon: UserCheck },
  { id: 'team_members', name: 'Team Members', icon: Users },
  { id: 'alumni', name: 'Alumni', icon: GraduationCap },
  { id: 'collaborators', name: 'Collaborators', icon: Handshake },
];

const LINKS = [
  ['google_scholar', 'Google Scholar'], ['researchgate', 'ResearchGate'], ['orcid', 'ORCID'],
  ['scopus', 'Scopus'], ['web_of_science', 'Web of Science'], ['ieee', 'IEEE Xplore'],
  ['linkedin', 'LinkedIn'], ['github', 'GitHub'],
];
const ICON = 'spin-hover grid h-11 w-11 place-items-center rounded-xl bg-primary-50 text-primary-700 transition-colors duration-200 hover:bg-sun-400 hover:text-primary-950 hover:shadow-card';
const isUrl = (value) => /^https?:\/\//i.test(value || '');

const order = (p) => (p.display_order === '' || p.display_order == null ? Infinity : Number(p.display_order));
export const byDisplayOrder = (a, b) => {
  const x = order(a), y = order(b);
  return x === y ? new Date(b.created_at || 0) - new Date(a.created_at || 0) : x - y;
};

const Links = ({ person, className }) => (
  <ul className={cn('flex flex-wrap gap-2', className)} style={{ perspective: 500 }}>
    {[...LINKS.filter(([key]) => isUrl(person.social_links?.[key])).map(([key, title]) => [key, title, person.social_links[key]]), ...(person.email ? [['email', 'Email', `mailto:${person.email}`]] : [])].map(([key, title, href]) => (
      <li key={key} >
        <a href={href} {...(key !== 'email' && { target: '_blank', rel: 'noopener noreferrer' })} title={key === 'email' ? person.email : title} aria-label={`${title}: ${person.name}`} className={ICON}>
          {BRAND_ICONS[key] ? <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true"><path d={BRAND_ICONS[key]} /></svg> : <Mail className="h-5 w-5" />}
        </a>
      </li>
    ))}
  </ul>
);

const Alumni = ({ person }) => person.category === 'alumni' && (person.period || person.current_position) && (
  <dl className="mb-4 space-y-1.5 text-sm">
    {person.period && <div className="flex gap-2"><dt><GraduationCap className="h-5 w-5 text-primary-500" /><span className="sr-only">With SESG</span></dt><dd>SESG, {person.period}</dd></div>}
    {person.current_position && <div className="flex gap-2"><dt><Briefcase className="h-5 w-5 text-primary-500" /><span className="sr-only">Now</span></dt><dd className="font-medium text-gray-900">{person.current_position}</dd></div>}
  </dl>
);

const Photo = ({ person, className, loading }) => <Img loading={loading} src={person.image} fallback={`https://ui-avatars.com/api/?name=${encodeURIComponent(person.name || '')}&size=400&background=2b3c96&color=ffffff`} alt={person.name} className={cn('h-full w-full object-cover object-top', className)} />;

/** Plain text with "## heading" and "- bullet" lines. */
const About = ({ text }) => {
  const blocks = [];
  text.split('\n').map((l) => l.trim()).filter(Boolean).forEach((line) => {
    const last = blocks[blocks.length - 1];
    if (line.startsWith('- ')) { if (last?.items) last.items.push(line.slice(2)); else blocks.push({ items: [line.slice(2)] }); } else blocks.push(line.startsWith('## ') ? { heading: line.slice(3) } : { text: line });
  });
  return <div className="article mt-8 !text-base">{blocks.map((b, i) => (b.heading ? <h4 key={i}>{b.heading}</h4> : b.items ? <ul key={i}>{b.items.map((t) => <li key={t}>{t}</li>)}</ul> : <p key={i}>{b.text}</p>))}</div>;
};

/** Shown for members who have no website of their own. */
function Profile({ person, onClose }) {
  const { items } = useCollection('publications');
  const papers = items.filter((p) => isAuthor(p, person)).sort(newestPublication);
  return (
    <Modal title={person.name} onClose={onClose}>
      <div className="seen p-5 sm:p-8">
        <div className="grid gap-7 sm:grid-cols-[220px_1fr]">
          <div className="aspect-[4/4.6] overflow-hidden rounded-2xl bg-primary-100"><Photo person={person} /></div>
          <div><p className="text-xl font-semibold text-primary-600">{person.title}</p><p className="mb-4 text-gray-600">{person.department}</p>
            <Alumni person={person} />
            {person.bio && <p className="mb-5 leading-relaxed">{person.bio}</p>}
            {person.research_interests?.length > 0 && <><h3 className="mb-1 font-semibold">Research interests</h3><p className="mb-5">{person.research_interests.join(', ')}</p></>}
            <Links person={person} />
          </div>
        </div>
        {person.about && <About text={person.about} />}
        {papers.length > 0 && <div className="mt-8"><h3 className="mb-3 text-xl font-bold">Publications with SESG</h3><PublicationList items={papers} /></div>}
      </div>
    </Modal>
  );
}

const Person = ({ person, onProfile, eager }) => {
  const button = 'hero-btn btn-primary relative mt-5 w-full overflow-hidden';
  const label = <><span className="relative">View Profile</span>{isUrl(person.website) ? <ExternalLink className="relative h-4 w-4" /> : <UserRound className="relative h-4 w-4" />}</>;
  return (
    <CardContainer containerClassName="h-full" strength={11}>
      <article className="group relative flex h-full flex-col rounded-2xl bg-white shadow-card transition-shadow duration-300 hover:shadow-lift" style={{ transformStyle: 'preserve-3d' }}>
        <div className="aspect-[4/4.6] overflow-hidden rounded-t-2xl bg-primary-100"><Photo person={person} loading={eager ? 'eager' : 'lazy'} className="transition-transform duration-700 group-hover:scale-[1.05]" /></div>
        <CardItem translateZ={52} className="relative -mt-16 mr-6">
          <div className="rounded-r-xl bg-primary-950 px-6 py-5 shadow-lift">
            <h2 className="text-xl font-bold leading-snug text-white">{person.name}</h2>
            <p className="mt-1 font-semibold text-sun-400">{person.title}</p>
            <p className="mt-0.5 text-sm text-primary-200">{person.department}</p>
          </div>
        </CardItem>
        <CardItem data-flat translateZ={30} className="flex flex-1 flex-col px-6 pb-6 pt-5">
          <Alumni person={person} />
          <div className="flex flex-1 flex-col justify-between">
            <Links person={person} />
            <div className="transition-transform duration-200 hover:-translate-y-1 active:scale-95">
              {isUrl(person.website)
                ? <a href={person.website} target="_blank" rel="noopener noreferrer" className={button}>{label}</a>
                : <button type="button" className={button} onClick={() => onProfile(person)}>{label}</button>}
            </div>
          </div>
        </CardItem>
      </article>
    </CardContainer>
  );
};

export default function People() {
  const state = useCollection('people');
  const [params, setParams] = useSearchParams();
  const tab = CATEGORIES.some((c) => c.id === params.get('group')) ? params.get('group') : 'advisors';
  const setTab = (group) => setParams({ group }, { replace: true });
  const category = CATEGORIES.find((c) => c.id === tab);
  const people = state.items.filter((p) => p.category === tab).sort(byDisplayOrder);
  const [profile, setProfile] = useState(null);
  return (
    <>
      {profile && <Profile person={profile} onClose={() => setProfile(null)} />}
      <PageHeader title="People" model="people" seo={state.items.length ? { data: listData(state.items.map((p) => personData(p, window.location.origin))) } : undefined} />
      <section className="shell py-14">
        <div className="mb-10 flex justify-center"><Tabs label="Group" items={CATEGORIES} value={tab} onChange={setTab} /></div>
        <Loaded state={state} loadingText="Loading team members..." isEmpty={!people.length} empty={tab === 'alumni' ? (
          <Empty icon={GraduationCap} title="Alumni will be listed here">
            <p>Did you work with SESG before? Write to us with your years in the group and where you are now, and we will add you.</p>
            <Link to="/contact" className="btn-primary">Contact us</Link>
          </Empty>
        ) : (
          <Empty icon={category.icon} title="No Members Found in this Category">
            <p>We are seeking members for our {category.name.toLowerCase()} team. Join us to contribute to cutting-edge research in sustainable energy and smart grid technologies.</p>
            <Link to="/contact" className="btn-primary">Contact us</Link>
          </Empty>
        )}>
          <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{people.map((p, i) => <Reveal className="h-full" key={p.id} delay={(i % 3) * 0.07}><Person person={p} onProfile={setProfile} eager={i < 3} /></Reveal>)}</div>
        </Loaded>
      </section>
    </>
  );
}
