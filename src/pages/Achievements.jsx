import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Banknote, Search, Trophy, Users } from 'lucide-react';
import { HexBand } from '@/components/Hexagons';
import { useCollection } from '@/contexts/DataContext';
import { CardContainer } from '@/components/ui/3d-card';
import { Empty, FeaturedBadge, FilterPanel, Loaded, PageHeader, Reveal } from '@/components/common';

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
                <Reveal key={a.id}>
                  <CardContainer containerClassName="h-full">
                    <article className="card h-full p-6">
                      <div className="flex items-start justify-between"><span className="grid h-12 w-12 place-items-center rounded-xl bg-primary-600 text-sun-400"><Icon className="h-6 w-6" /></span>{a.is_featured && <FeaturedBadge />}</div>
                      <h3 className="mt-4 text-lg font-bold">{a.name}</h3>
                      <p className="mt-2 leading-relaxed text-gray-600">{a.description}</p>
                      <p className="mt-4 text-sm text-gray-600"><span className="font-semibold capitalize text-primary-700">{a.category}</span>, {a.year}</p>
                      {[['Organization', a.organization], ['Recipient', a.recipient], ['Amount', a.amount]].filter(([, v]) => v).map(([k, v]) => <p key={k} className="text-sm text-gray-600">{k}: {v}</p>)}
                    </article>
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
