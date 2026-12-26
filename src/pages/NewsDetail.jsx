import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calendar, Clock, User } from 'lucide-react';
import { useCollection, useData } from '@/contexts/DataContext';
import { toPlainText } from '@/components/ArticleContent';
import ArticleLayout from '@/components/ArticleLayout';
import { CategoryBadge, Empty, FeaturedBadge, LoadFailed, Loading } from '@/components/common';
import { findByLink, formatDate, newsUrl } from '@/lib/utils';
import { articleData } from '@/data/seo';
import usePageTitle from '@/lib/usePageTitle';

export default function NewsDetail() {
  const { slug } = useParams();
  const { fetchItem } = useData();
  const { items: news, loading, failed, reload } = useCollection('news');
  // The short link is matched against the list; the full article is then fetched by its real id.
  // On the first page of a visit the article introduces itself (scripts/seo.mjs), so nothing has to wait for the list.
  const known = findByLink(news, slug) || (window.story?.type === 'news' && findByLink([window.story.item], slug)) || null;
  const id = known?.id;
  const [{ item: full, state }, setResult] = useState({ item: null, state: 'loading' });
  // Title, summary and cover show at once. The text follows.
  const waiting = state === 'loading' || Boolean(full && full.id !== id);
  const item = waiting ? known : full;
  usePageTitle(item?.title || 'News', item ? { description: item.excerpt, image: item.image, type: 'article', data: articleData(item, window.location.origin + newsUrl(item), window.location.origin) } : { hidden: (!waiting && state === 'missing') || (!loading && !id) });

  const load = useCallback(() => {
    if (!id) return undefined;
    let current = true;
    setResult({ item: null, state: 'loading' });
    const show = (found) => current && setResult((shown) => {
      if (found?.status !== 'published') return { item: null, state: 'missing' };
      return shown.item && shown.item.updated_at === found.updated_at ? shown : { item: found, state: 'ready' };
    });
    fetchItem('news', id, { later: show, wanted: () => current })
      .then(show)
      .catch(() => current && setResult({ item: null, state: 'failed' }));
    return () => { current = false; };
  }, [fetchItem, id]);
  useEffect(() => load(), [load]);

  if (failed && !id) return <div className="pt-28"><LoadFailed onRetry={reload} /></div>;
  if (loading && !id) return <div className="min-h-screen pt-28"><Loading text="Loading article..." /></div>;
  if (!waiting && state === 'failed') return <div className="pt-28"><LoadFailed onRetry={load} /></div>;
  if (!item) return <div className="pt-28"><Empty title="Article not found"><p>It may have been moved or removed.</p><Link to="/news" className="btn-primary">Back to News</Link></Empty></div>;

  const minutes = Math.max(1, Math.round(toPlainText(item.content).split(/\s+/).length / 200));
  const related = news
    .filter((n) => n.id !== item.id && n.status === 'published' && (n.category === item.category || n.tags?.some((t) => item.tags?.includes(t))))
    .slice(0, 3).map((n) => ({ id: n.id, to: newsUrl(n), image: n.card_image || n.image, title: n.title, detail: formatDate(n.published_date) }));
  return (
    <ArticleLayout
      waiting={waiting} item={item} image={item.image} imageAlt={item.image_alt || item.title} back={{ to: '/news', label: 'Back to News' }} related={related} relatedTitle="Related Articles"
      badges={<><CategoryBadge category={item.category} onDark />{item.is_featured && <FeaturedBadge />}</>}
      meta={<>
        <span className="flex items-center gap-2"><User className="h-4 w-4" />{item.author}</span>
        <span className="flex items-center gap-2"><Calendar className="h-4 w-4" />{formatDate(item.published_date, { year: 'numeric', month: 'long', day: 'numeric' })}</span>
        <span className="flex items-center gap-2"><Clock className="h-4 w-4" /><span className={waiting ? 'invisible' : undefined}>{minutes} min read</span></span>
      </>}
    >
      {item.google_calendar_link && <a href={item.google_calendar_link} target="_blank" rel="noopener noreferrer" className="btn-secondary mt-8"><Calendar className="h-4 w-4" />Open event calendar</a>}
      {item.updated_at && item.updated_at !== item.created_at && <p className="mt-10 border-t border-gray-200 pt-5 text-sm text-gray-600">Last updated {formatDate(item.updated_at)}</p>}
    </ArticleLayout>
  );
}
