import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useCollection } from '@/contexts/DataContext';
import { CardContainer, CardItem } from './ui/3d-card';
import { Img, Reveal } from './common';
import { formatDate, NEWS_CATEGORIES, newsUrl } from '@/lib/utils';

const LONG = { year: 'numeric', month: 'long', day: 'numeric' };
const Meta = ({ item }) => <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-primary-200"><span className="rounded bg-white/15 px-2 py-0.5 text-xs font-bold text-white">{NEWS_CATEGORIES[item.category] || 'News'}</span>{formatDate(item.published_date, LONG)}</p>;

const HEX = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='336' height='582'%3E%3Cpath d='M168 0l168 97v194l-168 97L0 291V97zM168 388v194' fill='none' stroke='%234254b3' stroke-opacity='.28' stroke-width='2'/%3E%3C/svg%3E\")";

/** Yellow event cards in a row that scrolls sideways, by arrow, wheel or swipe. */
function EventRow({ items }) {
  const row = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: true });
  const measure = () => { const el = row.current; if (el) setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 }); };
  useEffect(() => { measure(); window.addEventListener('resize', measure); return () => window.removeEventListener('resize', measure); }, [items.length]);
  const move = (d) => row.current.scrollBy({ left: d * row.current.firstElementChild.offsetWidth, behavior: 'smooth' });
  const arrow = 'grid h-12 w-12 place-items-center rounded-full border border-white/40 text-white transition-colors enabled:hover:bg-sun-400 enabled:hover:text-primary-950 disabled:opacity-35';
  return (
    <div className="mt-14">
      <div className="mb-5 flex items-center justify-between"><h3 className="text-2xl font-bold text-white">More events</h3>
        {!(edge.start && edge.end) && <div className="flex gap-2"><button className={arrow} aria-label="Previous events" disabled={edge.start} onClick={() => move(-1)}><ChevronLeft /></button><button className={arrow} aria-label="Next events" disabled={edge.end} onClick={() => move(1)}><ChevronRight /></button></div>}</div>
      <ul ref={row} onScroll={measure} className="-mx-3 flex snap-x snap-mandatory overflow-x-auto pb-4 [scrollbar-width:none]">
        {items.map((item) => (
          <li key={item.id} className="w-[88%] shrink-0 snap-start px-3 pt-2 sm:w-1/2 lg:w-1/3">
            <CardContainer containerClassName="h-full" strength={9}>
              <Link to={newsUrl(item)} className="group flex h-full min-h-[230px] flex-col rounded-2xl bg-sun-400 text-primary-950 transition-colors hover:bg-sun-300">
                <CardItem translateZ={34} className="flex-1 p-6"><span className="rounded-full bg-primary-950/10 px-3 py-1 text-xs font-bold">{NEWS_CATEGORIES[item.category]}</span><p className="mt-5 line-clamp-3 font-heading text-xl font-semibold leading-snug">{item.title}</p></CardItem>
                <p className="flex items-center gap-2 border-t border-primary-950/20 px-6 py-4 font-semibold"><CalendarDays className="h-5 w-5" aria-hidden="true" />{formatDate(item.published_date)}<ArrowRight className="ml-auto h-5 w-5 transition-transform group-hover:translate-x-1.5" /></p>
              </Link>
            </CardContainer>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function HomeNews() {
  const { items, loading, failed } = useCollection('news');
  const news = items.filter((n) => n.status === 'published');
  if (loading) {
    return (
      <section aria-busy="true" aria-label="Loading news" className="bg-primary-950 py-20"><div className="shell animate-pulse">
        <h2 className="mb-10 text-3xl font-bold text-white sm:text-4xl">News &amp; Events</h2>
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-12"><div><div className="aspect-[16/10] rounded-2xl bg-white/10" /><div className="mt-5 h-7 w-4/5 rounded bg-white/10" /></div>
          <div className="space-y-7">{[0, 1, 2].map((i) => <div key={i} className="flex gap-5"><div className="flex-1 space-y-3"><div className="h-4 w-1/3 rounded bg-white/10" /><div className="h-6 rounded bg-white/10" /></div><div className="h-24 w-28 rounded-xl bg-white/10 sm:w-44" /></div>)}</div></div>
      </div></section>
    );
  }
  if (failed || !news.length) return null;
  const lead = news.find((n) => n.is_featured) || news[0];
  const list = news.filter((n) => n !== lead).slice(0, 3);
  const events = news.filter((n) => n !== lead && !list.includes(n) && n.category !== 'news');
  return (
    <section className="later overflow-hidden bg-primary-950 py-20 text-white" style={{ backgroundImage: HEX, backgroundPosition: 'center top' }}>
      <div className="shell">
        <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-3xl font-bold text-white sm:text-4xl">News &amp; Events</h2>
          <div className="flex gap-3"><Link to="/news?show=news" className="btn-sun px-6">All News</Link><Link to="/news?show=events" className="btn-sun px-6">All Events</Link></div>
        </div>
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
          <Reveal>
            <CardContainer strength={5}>
              <Link to={newsUrl(lead)} className="group block">
                <div className="aspect-[16/10] overflow-hidden rounded-2xl bg-primary-900"><Img src={lead.card_image || lead.image} alt={lead.image_alt || ''} className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105" /></div>
                <CardItem translateZ={30} className="pt-5"><Meta item={lead} /><h3 className="mt-3 text-2xl font-bold leading-tight text-white transition-colors group-hover:text-sun-400 sm:text-3xl">{lead.title}</h3></CardItem>
              </Link>
            </CardContainer>
          </Reveal>
          <ul className="divide-y divide-white/25">
            {list.map((item, i) => (
              <li key={item.id}><Reveal delay={0.08 + i * 0.08}>
                <Link to={newsUrl(item)} className={`group flex items-start gap-5 pb-7 ${i ? 'pt-7' : ''}`}>
                  <div className="min-w-0 flex-1"><Meta item={item} /><h3 className="mt-2.5 line-clamp-3 text-lg font-bold leading-snug text-white transition-colors group-hover:text-sun-400 sm:text-xl">{item.title}</h3></div>
                  <div className="h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-primary-900 sm:h-28 sm:w-44"><Img src={item.card_image || item.image} alt="" className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-110" /></div>
                </Link>
              </Reveal></li>
            ))}
          </ul>
        </div>
        {events.length > 0 && <EventRow items={events} />}
      </div>
    </section>
  );
}
