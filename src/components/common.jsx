import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RotateCw, Search, X } from 'lucide-react';
import { useScene } from './three/view';
import { CardContainer, CardItem } from './ui/3d-card';
import { cn, formatDate, NEWS_CATEGORIES, newsUrl, resized } from '@/lib/utils';
import usePageTitle from '@/lib/usePageTitle';
import { onFirstUse } from '@/lib/firstUse';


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
  // As tall as the screen, so that nothing below is seen moving when the list arrives.
  if (state.loading) return <div className="min-h-screen"><Loading text={loadingText} /></div>;
  if (state.failed) return <LoadFailed onRetry={state.reload} />;
  return isEmpty ? empty : children;
};

/** Photo that loads a smaller copy when it can, then the original, then a stand-in. */
export const Img = ({ src, alt, fallback = '/logo.jpg', size = 800, className, ...rest }) => {
  // A phone never needs the large copy.
  const width = size > 800 && window.innerWidth < 640 ? 800 : size;
  const choices = [...new Set([resized(src, width), src, fallback])].filter(Boolean);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => setAttempt(0), [src]);
  return <img src={choices[Math.min(attempt, choices.length - 1)]} alt={alt} loading="lazy" decoding="async" onError={() => setAttempt((n) => (n < choices.length - 1 ? n + 1 : n))} className={className} {...rest} />;
};

/** Rises into place the first time it is seen. Plain CSS transitions, so it stays smooth while the page is busy. */
export const Reveal = ({ children, className, delay = 0 }) => {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false); // kept in state: a class added by hand is lost when className changes
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setSeen(true); observer.disconnect(); } }, { rootMargin: '0px 0px -40px' });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} className={cn('reveal', seen && 'seen', className)} style={{ transitionDelay: `${delay}s` }}>{children}</div>;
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

/** Search, category and sorting in one panel that overlaps the page header. */
export const FilterPanel = ({ tabs, tab, onTab, search, onSearch, placeholder, children, onClear }) => (
  <section aria-label="Filters" className="shell relative z-10 -mt-12">
    <div className="enter rounded-3xl bg-white p-4 shadow-lift sm:p-6">
      {/* Even tiles on phones, a row of pills on larger screens */}
      <div className="mb-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap" role="group" aria-label="Category">
        {tabs.map(({ id, name, count, icon: Icon }) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => onTab(id)} className={cn('group flex min-h-[48px] items-center gap-1.5 rounded-2xl bg-primary-50 px-2.5 text-[clamp(0.7rem,3.6vw,0.95rem)] font-semibold text-primary-800 transition duration-200 hover:bg-primary-100 active:scale-[0.98] aria-pressed:bg-primary-600 aria-pressed:text-white aria-pressed:shadow-card sm:min-h-[44px] sm:gap-2 sm:rounded-full sm:px-5 sm:text-base sm:hover:-translate-y-0.5', tabs.length % 2 && 'first:col-span-2 first:justify-center')}>
            {Icon && <Icon className="hidden h-4 w-4 shrink-0 sm:block" aria-hidden="true" />}<span className="min-w-0 text-left leading-tight">{name}</span>
            {count != null && <span className={cn('ml-auto rounded-full bg-white px-1.5 py-0.5 text-xs font-bold tabular-nums text-primary-700 group-aria-pressed:bg-sun-400 group-aria-pressed:text-primary-950 sm:ml-0 sm:px-2', tabs.length % 2 && 'group-first:ml-0')}>{count}</span>}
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

const HEX = { clipPath: 'polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)' };
const Badges = ({ item, className }) => <div className={cn('absolute left-4 top-4 flex flex-wrap gap-1.5', className)}>{item.is_featured && <FeaturedBadge />}<CategoryBadge category={item.category} /></div>;
const Credit = ({ item }) => <>{formatDate(item.published_date)}{item.author && `, by ${item.author}`}</>;

/** Heading of a page section: an icon, the title and a thin line to the edge. */
export const SectionTitle = ({ icon: Icon, id, children }) => (
  <div className="mb-9 flex items-center gap-4">
    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary-950 text-sun-400"><Icon className="h-6 w-6" aria-hidden="true" /></span>
    <h2 id={id} className="text-2xl font-bold sm:text-4xl">{children}</h2>
    <span className="h-px flex-1 bg-primary-950/10" aria-hidden="true" />
  </div>
);

/** Story card with the day and month in a hexagon on the edge of the picture. */
export const NewsCard = ({ item }) => (
  <CardContainer containerClassName="h-full" strength={7}>
    <Link to={newsUrl(item)} className="group flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-card transition-shadow duration-300 hover:shadow-lift">
      <div className="relative">
        <div className="h-56 overflow-hidden rounded-t-3xl bg-primary-100"><Img src={item.card_image || item.image} alt={item.image_alt || ''} className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105" /></div>
        <Badges item={item} />
        {item.published_date && (
          <span aria-hidden="true" className="absolute -bottom-7 right-5 grid h-[4.6rem] w-[5.3rem] place-content-center bg-primary-950 text-center transition-colors duration-300 group-hover:bg-primary-600" style={HEX}>
            <span className="font-heading text-2xl font-bold leading-none text-sun-400">{formatDate(item.published_date, { day: 'numeric' })}</span><span className="mt-1 text-xs font-semibold leading-none text-white">{formatDate(item.published_date, { month: 'short' })}</span>
          </span>
        )}
      </div>
      <CardItem translateZ={26} className="flex flex-1 flex-col p-6 pt-5">
        <p className="pr-24 text-sm text-gray-600"><Credit item={item} /></p>
        <h3 className="mt-3 text-lg font-bold leading-snug transition-colors group-hover:text-primary-600">{item.title}</h3>
        {item.excerpt && <p className="mt-2 line-clamp-3 text-gray-600">{item.excerpt}</p>}
        <span className="mt-auto inline-flex items-center gap-1.5 pt-5 font-semibold text-primary-600">Read more<ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1.5" /></span>
      </CardItem>
    </Link>
  </CardContainer>
);

/** The first featured story: a large picture over a dark panel. */
const LeadStory = ({ item, wide }) => (
  <CardContainer containerClassName="h-full" strength={3}>
    <Link to={newsUrl(item)} className={cn('group flex h-full flex-col overflow-hidden rounded-3xl bg-primary-950 shadow-lift', wide && 'lg:flex-row')}>
      <div className="relative min-h-0 flex-1 overflow-hidden"><Img size={1200} src={item.card_image || item.image} alt={item.image_alt || ''} loading="eager" className="aspect-[5/3] h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]" /><Badges item={item} className="left-auto right-4" /></div>
      <CardItem translateZ={24} className={cn('relative isolate overflow-hidden p-6 text-primary-100 sm:p-9', wide && 'flex flex-col justify-center lg:w-[42%]')}>
        <span aria-hidden="true" className="absolute -bottom-24 -right-16 -z-10 aspect-[1.14] w-60 bg-primary-600/40 transition-transform duration-700 group-hover:scale-125" style={HEX} />
        <p className="text-sm"><Credit item={item} /></p>
        <h3 className="mt-2.5 text-2xl font-bold leading-tight text-white transition-colors group-hover:text-sun-400 sm:text-3xl">{item.title}</h3>
        {item.excerpt && <p className="mt-3 line-clamp-3 leading-relaxed sm:text-lg">{item.excerpt}</p>}
        <span className="mt-6 inline-flex min-h-[44px] w-fit items-center gap-2 rounded-lg bg-sun-400 px-5 font-semibold text-primary-950">Read the story<ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" /></span>
      </CardItem>
    </Link>
  </CardContainer>
);

/** The other featured stories: picture on the left, text on the right, also on phones. */
const SideStory = ({ item }) => (
  <CardContainer containerClassName="h-full" strength={5}>
    <Link to={newsUrl(item)} className="group flex h-full min-h-[13rem] overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-primary-950/5 transition-shadow duration-300 hover:shadow-lift">
      <div className="relative w-[36%] shrink-0 overflow-hidden bg-primary-100"><Img size={400} src={item.card_image || item.image} alt={item.image_alt || ''} className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105" /></div>
      <CardItem translateZ={22} className="flex min-w-0 flex-1 flex-col p-4 sm:p-6">
        <div className="mb-2.5 flex flex-wrap gap-1.5"><FeaturedBadge /><span className="chip bg-primary-950 text-white">{NEWS_CATEGORIES[item.category] || 'News'}</span></div>
        <h3 className="line-clamp-6 font-bold leading-snug transition-colors group-hover:text-primary-600 sm:text-xl">{item.title}</h3>
        <p className="mt-2 text-sm text-gray-600"><Credit item={item} /></p>
        <span className="mt-auto inline-flex items-center gap-1.5 pt-3 text-sm font-semibold text-primary-600 sm:text-base">Read the story<ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1.5" /></span>
      </CardItem>
    </Link>
  </CardContainer>
);

/** One story fills the row, two share it, and from three on a large one has two beside it. Any more follow in pairs. */
export const FeaturedStories = ({ items }) => {
  if (items.length < 3) return <div className={cn('grid gap-6 lg:gap-7', items.length === 2 && 'lg:grid-cols-2')}>{items.map((n, i) => <Reveal key={n.id} className="h-full" delay={i * 0.08}><LeadStory item={n} wide={items.length === 1} /></Reveal>)}</div>;
  const [lead, ...others] = items;
  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:gap-7">
      <Reveal key={lead.id} className="lg:col-span-7"><LeadStory item={lead} /></Reveal>
      <div className="grid gap-6 lg:col-span-5 lg:gap-7">{others.slice(0, 2).map((n, i) => <Reveal key={n.id} className="h-full" delay={0.08 + i * 0.08}><SideStory item={n} /></Reveal>)}</div>
      {others.slice(2).map((n) => <Reveal key={n.id} className="lg:col-span-6"><SideStory item={n} /></Reveal>)}
    </div>
  );
};

/** Google maps and calendars are heavy, so they load only when the visitor is about to reach them. */
export const LazyFrame = ({ className, title, ...rest }) => {
  const ref = useRef(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setNear(true); observer.disconnect(); } }, { rootMargin: '250px' });
    const cancel = onFirstUse(() => observer.observe(ref.current));
    return () => { cancel(); observer.disconnect(); };
  }, []);
  return <div ref={ref} className={cn('overflow-hidden bg-primary-50', className)}>{near && <iframe title={title} className="h-full w-full border-0" {...rest} />}</div>;
};

export const Pagination = ({ page, pages, onChange }) => {
  const turned = useRef(false);
  // After the new page is drawn: scrolling first would aim at the old, often longer, list.
  useEffect(() => { if (turned.current) { turned.current = false; document.getElementById('results')?.scrollIntoView({ block: 'start', behavior: 'instant' }); } }, [page]);
  if (pages < 2) return null;
  const go = (n) => { turned.current = true; onChange(n); };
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
