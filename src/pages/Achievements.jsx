import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, Banknote, Search, Trophy, Users } from 'lucide-react';
import { achievementUrl } from '@/lib/utils';
import { HexBand } from '@/components/Hexagons';
import { useCollection } from '@/contexts/DataContext';
import { CardContainer } from '@/components/ui/3d-card';
import { Empty, FeaturedBadge, FilterPanel, Img, Loaded, PageHeader, Reveal } from '@/components/common';

const HEX = { clipPath: 'polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)' };
const ICONS = { award: Award, funding: Banknote, recognition: Users };
const TABS = [{ id: 'all', name: 'All Achievements', icon: Trophy }, { id: 'award', name: 'Awards', icon: Award }, { id: 'funding', name: 'Funding', icon: Banknote }, { id: 'recognition', name: 'Recognition', icon: Users }];

export default function Achievements() {
  const state = useCollection('achievements');
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const inTab = (id) => state.items.filter((a) => id === 'all' || a.category === id);
  const found = (a) => { const text = [a.name, a.description, a.organization, a.recipient, a.year].filter(Boolean).join(' ').toLowerCase(); return words.every((w) => text.includes(w)); };
  const items = inTab(tab).filter(found)
    .sort((a, b) => Number(b.is_featured || 0) - Number(a.is_featured || 0) || (Number(b.year) || 0) - (Number(a.year) || 0));
  return (
    <>
      <PageHeader title="Achievements" model="achievements" />
      <FilterPanel tabs={TABS.map((t) => ({ ...t, count: state.loading ? undefined : inTab(t.id).length }))} tab={tab} onTab={setTab} search={search} onSearch={setSearch} placeholder="Search by title, organization or year" />
      <HexBand><section className="shell py-12">
        <Loaded state={state} loadingText="Loading achievements..." isEmpty={!items.length} empty={words.length ? (
          <Empty icon={Search} title="Nothing matches your search"><p>Try a different word.</p><button type="button" className="btn-primary" onClick={() => { setSearch(''); setTab('all'); }}>View All Achievements</button></Empty>
        ) : (
          <Empty icon={Award} title="No Achievements Found">
            <p>{tab === 'all' ? 'Our achievements database is being updated. Stay tuned as we prepare to showcase our significant achievements and milestones.' : `No ${tab} achievements available at the moment. Try switching to a different category.`}</p>
            {tab === 'all' ? <Link to="/publications" className="btn-primary">See our publications</Link> : <button className="btn-primary" onClick={() => setTab('all')}>View All Achievements</button>}
          </Empty>
        )}>
          <h2 className="sr-only">List of achievements</h2>
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {items.map((a) => {
              const Icon = ICONS[a.category] || Award;
              return (
                <Reveal key={a.id} className="h-full">
                  <CardContainer containerClassName="h-full">
                    <Link to={achievementUrl(a)} className="group flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-card transition-shadow duration-300 hover:shadow-lift">
                      {a.image && <div className="h-52 overflow-hidden bg-primary-100"><Img src={a.image} alt="" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" /></div>}
                      <div className="flex flex-1 flex-col p-6 sm:p-7">
                        <div className="flex items-start justify-between"><span className="grid h-14 w-16 place-items-center bg-primary-950 text-sun-400" style={HEX}><Icon className="h-6 w-6" aria-hidden="true" /></span>{a.is_featured && <FeaturedBadge />}</div>
                        <p className="mt-4 text-sm text-gray-600"><span className="font-semibold capitalize text-primary-700">{a.category}</span>, {a.year}</p>
                        <h3 className="mt-1.5 text-xl font-bold leading-snug transition-colors group-hover:text-primary-600">{a.name}</h3>
                        <p className="mt-2 line-clamp-4 leading-relaxed text-gray-600">{a.description}</p>
                        {[['Organization', a.organization], ['Recipient', a.recipient], ['Amount', a.amount]].filter(([, v]) => v).map(([k, v]) => <p key={k} className="mt-2 text-sm text-gray-600">{k}: <span className="font-medium text-primary-950">{v}</span></p>)}
                        <span className="mt-auto inline-flex items-center gap-1.5 pt-5 font-semibold text-primary-600">Read more<ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1.5" /></span>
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
