import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Banknote, Users } from 'lucide-react';
import { useCollection } from '@/contexts/DataContext';
import { CardContainer } from '@/components/ui/3d-card';
import { Empty, FeaturedBadge, Loaded, PageHeader, Reveal, Tabs } from '@/components/common';

const TABS = [{ id: 'all', name: 'All Achievements' }, { id: 'award', name: 'Awards' }, { id: 'funding', name: 'Funding' }, { id: 'recognition', name: 'Recognition' }];
const ICONS = { award: Award, funding: Banknote, recognition: Users };

export default function Achievements() {
  const state = useCollection('achievements');
  const [tab, setTab] = useState('all');
  const items = state.items.filter((a) => tab === 'all' || a.category === tab)
    .sort((a, b) => Number(b.is_featured || 0) - Number(a.is_featured || 0) || (Number(b.year) || 0) - (Number(a.year) || 0));
  return (
    <>
      <PageHeader title="Achievements" model="achievements" />
      <section className="shell py-14">
        <div className="mb-10 flex justify-center"><Tabs label="Category" items={TABS} value={tab} onChange={setTab} /></div>
        <Loaded state={state} loadingText="Loading achievements..." isEmpty={!items.length} empty={(
          <Empty icon={Award} title="No Achievements Found">
            <p>{tab === 'all' ? 'Our achievements database is being updated. Stay tuned as we prepare to showcase our significant achievements and milestones.' : `No ${tab} achievements available at the moment. Try switching to a different category.`}</p>
            {tab === 'all' ? <Link to="/publications" className="btn-primary">See our publications</Link> : <button className="btn-primary" onClick={() => setTab('all')}>View All Achievements</button>}
          </Empty>
        )}>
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
      </section>
    </>
  );
}
