import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, ChevronDown, RotateCw, Search, X } from 'lucide-react';
import { useScene } from './three/view';
import { CardContainer, CardItem } from './ui/3d-card';
import { cn, formatDate, NEWS_CATEGORIES, newsUrl, resized } from '@/lib/utils';
import usePageTitle from '@/lib/usePageTitle';


export const Loading = ({ text = 'Loading...' }) => (
  <div role="status" className="flex flex-col items-center gap-3 py-16 text-sm text-gray-600">
    <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-primary-100 border-t-primary-600" />{text}
  </div>
);

export const Empty = ({ icon: Icon, title, children }) => (
  <div className="mx-auto max-w-xl py-14 text-center">
    {Icon && <Icon className="mx-auto mb-4 h-12 w-12 text-primary-300" aria-hidden="true" />}
    <h3 className="text-xl font-semibold">{title}</h3>
    <div className="mt-2 space-y-5 text-gray-600">{children}</div>
  </div>
);

export const LoadFailed = ({ onRetry }) => (
  <Empty title="This content could not be loaded">
    <p>The database did not answer. Check your connection and try again.</p>
    <button className="btn-primary" onClick={onRetry}><RotateCw className="h-4 w-4" />Try again</button>
  </Empty>
);

/** Shows the right thing for a collection that is loading, failed, empty or ready. */
export const Loaded = ({ state, loadingText, empty, isEmpty, children }) => {
  if (state.loading) return <Loading text={loadingText} />;
  if (state.failed) return <LoadFailed onRetry={state.reload} />;
  return isEmpty ? empty : children;
};

/** Photo that loads a smaller copy when it can, then the original, then a stand-in. */
export const Img = ({ src, alt, fallback = '/logo.jpg', size = 800, className, ...rest }) => {
  const choices = [...new Set([resized(src, size), src, fallback])].filter(Boolean);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => setAttempt(0), [src]);
  return <img src={choices[Math.min(attempt, choices.length - 1)]} alt={alt} loading="lazy" decoding="async" onError={() => setAttempt((n) => (n < choices.length - 1 ? n + 1 : n))} className={className} {...rest} />;
};

/** Rises into place the first time it is seen. Plain CSS transitions, so it stays smooth while the page is busy. */
export const Reveal = ({ children, className, delay = 0 }) => {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { el.classList.add('seen'); observer.disconnect(); } }, { rootMargin: '0px 0px -40px' });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} className={cn('reveal', className)} style={{ transitionDelay: `${delay}s` }}>{children}</div>;
};

export const PageHeader = ({ title, model = 'hub', seo, children }) => {
  usePageTitle(title, seo);
  useScene({ kind: 'model', model, height: 'h-[480px] lg:h-[430px]' }, [model]);
  return (
    <header className="pointer-events-none relative h-[480px] lg:h-[430px]">
      <div className="shell pt-28 lg:flex lg:h-full lg:items-center lg:pt-20">
        <div className="enter lg:max-w-[52%]">
          <h1 className="text-4xl font-bold leading-[1.08] text-white sm:text-5xl lg:text-6xl">{title}</h1>
          {children && <div className="mt-4 max-w-xl text-lg text-primary-100">{children}</div>}
        </div>
      </div>
    </header>
  );
};

export const Tabs = ({ items, value, onChange, label }) => (
  <div role="group" aria-label={label} className="flex flex-wrap gap-1 rounded-xl border border-gray-200 bg-white p-1">
    {items.map((item) => (
      <button key={item.id} type="button" className="tab" aria-pressed={value === item.id} onClick={() => onChange(item.id)}>
        {item.name}{item.count != null && <span className="ml-1.5 opacity-75">{item.count}</span>}
      </button>
    ))}
  </div>
);

/** Dropdown with its label inside the box. */
export const Select = ({ label, value, onChange, children, active }) => (
  <label className={cn('group relative block min-w-[9.5rem] flex-1 rounded-xl border-2 bg-white transition-colors focus-within:border-primary-600 hover:border-primary-400', active ? 'border-primary-600' : 'border-gray-200')}>
    <span className="pointer-events-none absolute left-4 top-2 text-xs font-medium text-gray-600">{label}</span>
    <select value={value} onChange={(e) => onChange(e.target.value)} className="h-[3.6rem] w-full cursor-pointer appearance-none truncate rounded-xl bg-transparent pb-1.5 pl-4 pr-10 pt-6 font-semibold text-primary-950 focus:outline-none">{children}</select>
    <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-primary-500 transition-transform group-focus-within:rotate-180" aria-hidden="true" />
  </label>
);

/** Search, category and sorting in one panel that overlaps the page header. */
export const FilterPanel = ({ tabs, tab, onTab, search, onSearch, placeholder, children, onClear }) => (
  <section aria-label="Filters" className="shell relative z-10 -mt-12">
    <div className="enter rounded-3xl bg-white p-4 shadow-lift sm:p-6">
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Category">
        {tabs.map((t) => (
          <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => onTab(t.id)} className="group inline-flex min-h-[44px] items-center gap-2 rounded-full bg-primary-50 px-5 font-semibold text-primary-800 transition duration-200 hover:-translate-y-0.5 hover:bg-primary-100 aria-pressed:bg-primary-600 aria-pressed:text-white aria-pressed:shadow-card">
            {t.name}{t.count != null && <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold tabular-nums text-primary-700 group-aria-pressed:bg-sun-400 group-aria-pressed:text-primary-950">{t.count}</span>}
          </button>
        ))}
        {onClear && <button type="button" className="inline-flex min-h-[44px] items-center gap-1.5 px-3 font-semibold text-gray-700 hover:text-primary-700" onClick={onClear}><X className="h-4 w-4" />Clear filters</button>}
      </div>
      <div className="flex flex-wrap gap-3">
        <label className="relative min-w-full flex-[2] sm:min-w-[18rem]"><span className="sr-only">Search</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-primary-500" aria-hidden="true" />
          <input type="search" value={search} onChange={(e) => onSearch(e.target.value)} placeholder={placeholder} className="h-[3.85rem] w-full rounded-xl border-2 border-gray-200 pl-12 pr-4 text-base text-gray-900 transition-colors placeholder:text-gray-500 hover:border-primary-400 focus:border-primary-600 focus:outline-none" /></label>
        {children}
      </div>
    </div>
  </section>
);

export const CategoryBadge = ({ category, onDark }) => (
  <span className={cn('chip', onDark ? 'bg-white text-primary-950' : { events: 'bg-primary-950 text-white', upcoming_events: 'bg-primary-600 text-white' }[category] || 'bg-white text-primary-800 shadow-card')}>
    {NEWS_CATEGORIES[category] || 'News'}
  </span>
);

export const FeaturedBadge = () => <span className="chip bg-sun-400 text-primary-950">Featured</span>;

const Byline = ({ item }) => <p className="flex flex-wrap items-center gap-x-2 text-sm text-gray-600"><Calendar className="h-4 w-4" aria-hidden="true" />{formatDate(item.published_date)}{item.author && <span>by {item.author}</span>}</p>;
const More = () => <span className="inline-flex items-center gap-1.5 font-semibold text-primary-600">Read more<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1.5" /></span>;
const Badges = ({ item }) => <div className="absolute left-4 top-4 flex gap-1.5">{item.is_featured && <FeaturedBadge />}<CategoryBadge category={item.category} /></div>;

export const NewsCard = ({ item }) => (
  <CardContainer containerClassName="h-full" strength={7}>
    <Link to={newsUrl(item)} className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-card transition-shadow duration-300 hover:shadow-lift">
      <div className="relative"><div className="h-56 overflow-hidden rounded-t-2xl bg-primary-100"><Img src={item.image} alt={item.image_alt || ''} className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105" /></div><Badges item={item} /></div>
      <CardItem translateZ={26} className="flex flex-1 flex-col p-6">
        <Byline item={item} />
        <h3 className="mt-2 text-lg font-bold leading-snug group-hover:text-primary-600">{item.title}</h3>
        {item.excerpt && <p className="mt-2 line-clamp-3 text-gray-600">{item.excerpt}</p>}
        <span className="mt-auto pt-5"><More /></span>
      </CardItem>
    </Link>
  </CardContainer>
);

/** Wide story: the whole picture at its own shape, with the text filling the rest. */
export const LeadStory = ({ item, flip }) => (
  <CardContainer strength={3}>
    <Link to={newsUrl(item)} className="group flex flex-col overflow-hidden rounded-3xl bg-primary-950 shadow-lift lg:h-[460px] lg:flex-row">
      <div className={cn('relative shrink-0 lg:max-w-[62%]', flip && 'lg:order-2')}><Img src={item.image} alt={item.image_alt || ''} className="h-auto w-full lg:h-full lg:w-auto lg:object-cover lg:object-left-top" /><Badges item={item} /></div>
      <CardItem translateZ={30} className="flex min-w-0 flex-1 flex-col justify-center p-7 text-primary-100 sm:p-10">
        <p className="text-sm">{formatDate(item.published_date)}{item.author && `, by ${item.author}`}</p>
        <h3 className="mt-3 text-2xl font-bold leading-tight text-white transition-colors group-hover:text-sun-400 sm:text-3xl">{item.title}</h3>
        {item.excerpt && <p className="mt-4 line-clamp-4 text-lg leading-relaxed">{item.excerpt}</p>}
        <span className="mt-7 inline-flex w-fit items-center gap-2 rounded-lg bg-sun-400 px-5 py-3 font-semibold text-primary-950">Read the story<ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1.5" /></span>
      </CardItem>
    </Link>
  </CardContainer>
);

/** Google maps and calendars are heavy, so they load only when the visitor is about to reach them. */
export const LazyFrame = ({ className, title, ...rest }) => {
  const ref = useRef(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setNear(true); observer.disconnect(); } }, { rootMargin: '250px' });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} className={cn('overflow-hidden bg-primary-50', className)}>{near && <iframe title={title} className="h-full w-full border-0" {...rest} />}</div>;
};

export const Pagination = ({ page, pages, onChange }) => {
  if (pages < 2) return null;
  const go = (n) => { onChange(n); document.getElementById('results')?.scrollIntoView({ block: 'start' }); };
  const start = Math.max(1, Math.min(page - 2, pages - 4));
  return (
    <nav aria-label="Pages" className="mt-8 flex flex-wrap items-center justify-center gap-1">
      <button className="btn-secondary" disabled={page === 1} onClick={() => go(page - 1)}>Previous</button>
      {Array.from({ length: Math.min(5, pages) }, (_, i) => start + i).map((n) => (
        <button key={n} aria-current={n === page ? 'page' : undefined} aria-label={`Page ${n}`} onClick={() => go(n)} className={cn('h-11 w-11 rounded-lg text-sm font-semibold', n === page ? 'bg-primary-600 text-white' : 'hover:bg-primary-50')}>{n}</button>
      ))}
      <button className="btn-secondary" disabled={page === pages} onClick={() => go(page + 1)}>Next</button>
    </nav>
  );
};
