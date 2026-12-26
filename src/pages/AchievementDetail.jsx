import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { Award, Banknote, Calendar, Landmark, UserRound } from 'lucide-react';
import ArticleLayout from '@/components/ArticleLayout';
import Facts from '@/components/Facts';
import { Empty, FeaturedBadge, LoadFailed, Loading } from '@/components/common';
import { achievementUrl } from '@/lib/utils';
import { known, storyOf, useStory } from '@/lib/story';
import { achievementData } from '@/data/seo';
import usePageTitle from '@/lib/usePageTitle';

export default function AchievementDetail() {
  const { slug } = useParams();
  const { item, items, loading, failed, missing, retry } = useStory('achievements', slug);
  usePageTitle(item?.name || 'Achievement', item ? { description: item.description, image: item.image, type: 'article', data: achievementData(item, window.location.origin + achievementUrl(item), window.location.origin) } : { hidden: missing });

  if (failed) return <div className="pt-28"><LoadFailed onRetry={retry} /></div>;
  if (loading) return <div className="min-h-screen pt-28"><Loading text="Loading achievement..." /></div>;
  if (!item) return <div className="pt-28"><Empty title="Achievement not found"><p>It may have been moved or removed.</p><Link to="/achievements" className="btn-primary">Back to Achievements</Link></Empty></div>;

  const facts = [[Calendar, 'Year', item.year], [Landmark, 'Organization', known(item.organization)], [UserRound, 'Recipient', known(item.recipient)], [Banknote, 'Amount', known(item.amount)]];
  const others = items.filter((a) => a.id !== item.id).sort((a, b) => Number(b.category === item.category) - Number(a.category === item.category) || (Number(b.year) || 0) - (Number(a.year) || 0));
  return (
    <ArticleLayout item={{ title: item.name, author: known(item.recipient), ...storyOf(item) }} image={item.image} imageAlt={item.name} back={{ to: '/achievements', label: 'Back to Achievements' }} what="achievement"
      related={others.slice(0, 3).map((a) => ({ id: a.id, to: achievementUrl(a), image: a.image, title: a.name, detail: a.year }))} relatedTitle="Other Achievements"
      badges={<><span className="chip bg-white px-3 py-1.5 text-sm capitalize text-primary-950"><Award className="h-4 w-4" />{item.category}</span>{item.is_featured && <FeaturedBadge />}</>}
      meta={<span className="flex items-center gap-2"><Calendar className="h-4 w-4" />{item.year}</span>}
      facts={<Facts label="Achievement details" rows={facts} link={known(item.link)} linkText="Read more about it" />} />
  );
}
