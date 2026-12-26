import React, { useEffect, useMemo, useState } from 'react';
import Hexagons from '@/components/Hexagons';
import { Link } from 'react-router-dom';
import { motion, useScroll, useSpring } from 'motion/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import ArticleActions from './ArticleActions';
import ArticleContent, { prepare } from './ArticleContent';
import PhotoStrip from './PhotoStrip';
import { resized, CONTACT_EMAIL, cn } from '@/lib/utils';
import { Img, Loading, Reveal } from './common';

function Contents({ headings }) {
  const [current, setCurrent] = useState(headings[0]?.id);
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setCurrent(e.target.id)), { rootMargin: '-15% 0px -70% 0px' });
    headings.forEach(({ id }) => { const el = document.getElementById(id); if (el) observer.observe(el); });
    return () => observer.disconnect();
  }, [headings]);
  return (
    <nav aria-label="In this article">
      <h2 className="mb-3 text-base font-bold">In this article</h2>
      <ul className="space-y-0.5 text-[0.95rem]">{headings.map((h) => (
        <li key={h.id}><a href={`#${h.id}`} aria-current={current === h.id ? 'location' : undefined} className="block rounded-lg px-3 py-2 leading-snug text-gray-600 transition-colors hover:text-primary-700 aria-[current]:bg-primary-600 aria-[current]:font-semibold aria-[current]:text-white">{h.text}</a></li>
      ))}</ul>
    </nav>
  );
}

/** 'wide' photos span the page, 'tall' ones sit beside the title. Either way the whole picture shows, edge to edge. */
const useShape = (src) => {
  const small = resized(src, window.innerWidth < 640 ? 800 : 1200);
  const known = window.story?.cover?.src === src && src ? window.story.cover : null; // measured when the site was built
  const describe = (width, height, url) => ({ shape: width / height >= 1.25 ? 'wide' : 'tall', url, width, height });
  const [found, setFound] = useState(() => (known ? describe(known.width, known.height, small) : {})); // { shape, url, width, height }
  useEffect(() => {
    if (!known) setFound({});
    if (!src) return undefined;
    const img = new Image();
    img.onload = () => { if (!known || img.dataset.original) setFound(describe(img.naturalWidth, img.naturalHeight, img.src)); };
    img.onerror = () => { if (small !== src && !img.dataset.original) { img.dataset.original = 'yes'; img.src = src; } };
    img.src = small;
    return () => { img.onload = null; img.onerror = null; };
  }, [src]); // eslint-disable-line react-hooks/exhaustive-deps
  return found;
};

/** Reading page for news, notes and projects. `facts` sits above the text. */
export default function ArticleLayout({ item, image, imageAlt, back, badges, meta, related, relatedTitle, facts, what, strip = true, waiting, children }) {
  const { shape, url, width, height } = useShape(image);
  const [first] = useState(() => Boolean(window.story?.cover && window.story.cover.src === image)); // shown at once, without fading in
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 160, damping: 30 });
  const { html, headings, photos: inText } = useMemo(() => prepare(item.content, { strip }), [item.content, strip]);
  // A cover from /events-photos is one more photo of the event. Posters are not, and covers from elsewhere are often in the text already.
  const photos = useMemo(() => (strip && image && inText.length && image.startsWith('/events-photos/') && !inText.some((p) => p.src === image) ? [{ src: image, alt: imageAlt || '' }, ...inText] : inText), [strip, image, imageAlt, inText]);
  return (
    <div className="article-page bg-white pt-20">
      <div className="hidden items-center justify-between border-b-2 border-primary-600 pb-3 print:flex">
        <img src="/bracu-logo.webp" width="183" height="168" alt="" className="h-16 w-auto" /><img src="/bsrm-logo.png" width="228" height="66" alt="" className="h-11 w-auto" />
        <div className="flex items-center gap-2.5"><img src="/logo192.png" width="192" height="192" alt="" className="h-12 w-12 rounded-lg" /><p className="font-heading text-xs font-bold leading-snug text-primary-950">Sustainable Energy and<br />Smart Grid Research Group</p></div>
      </div>
      <motion.div aria-hidden="true" className="no-print fixed inset-x-0 top-20 z-40 h-1 origin-left bg-sun-400" style={{ scaleX: progress }} />
      <header className="relative isolate overflow-hidden bg-primary-950 text-white print:bg-white"><Hexagons behind />
        <div className={cn('mx-auto max-w-6xl px-4 pt-8 sm:px-6', shape === 'wide' ? 'pb-32 sm:pb-56' : 'pb-14', shape === 'tall' && 'grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:items-center')}>
          <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease: [0.2, 0.7, 0.2, 1] }}>
            <Link to={back.to} className="no-print inline-flex min-h-[44px] items-center gap-1.5 font-semibold text-primary-200 hover:text-sun-400"><ArrowLeft className="h-4 w-4" />{back.label}</Link>
            <div className="mb-4 mt-6 flex flex-wrap gap-2">{badges}</div>
            <h1 className="max-w-4xl text-3xl font-bold leading-[1.14] text-white sm:text-[2.7rem] print:text-black">{item.title}</h1>
            <div className="mt-6 flex flex-wrap gap-x-7 gap-y-2 text-primary-100 print:text-black">{meta}</div>
          </motion.div>
          {shape === 'tall' && <motion.img src={url} width={width} height={height} fetchpriority="high" alt={imageAlt || ''} initial={{ opacity: first ? 1 : 0, y: first ? 0 : 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }} className="article-cover-tall h-auto w-full rounded-2xl shadow-lift" />}
        </div>
      </header>
      {shape === 'wide' && (
        <div className="article-cover relative z-10 mx-auto -mt-24 max-w-6xl px-4 sm:-mt-44 sm:px-6">
          <motion.img src={url} width={width} height={height} fetchpriority="high" alt={imageAlt || ''} initial={{ opacity: first ? 1 : 0, y: first ? 0 : 60 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.1 }} className="h-auto w-full rounded-3xl shadow-lift" />
        </div>
      )}
      <div className="article-body mx-auto grid max-w-6xl gap-12 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_260px] xl:gap-16">
        <div className="min-w-0">
          {facts}
          {item.excerpt && <p className="mb-9 font-heading text-xl font-medium leading-relaxed text-primary-800 sm:text-[1.4rem]">{item.excerpt}</p>}
          {waiting ? <div className="min-h-screen"><Loading text="Loading the text..." /></div> : <ArticleContent html={html} />}
          {!waiting && photos.length > 1 && <PhotoStrip photos={photos} />}
          {item.tags?.length > 0 && <p className="mt-10 flex flex-wrap gap-2">{item.tags.map((t) => <span key={t} className="chip bg-primary-50 px-3 py-1.5 text-primary-800">{t}</span>)}</p>}
          <div className={cn('mt-12', waiting && 'invisible')}><ArticleActions item={item} what={what} html={html} cover={image} photos={photos} /></div>
          <p className="mt-8 hidden border-t border-gray-400 pt-3 text-xs print:block">{window.location.origin}{window.location.pathname}<br />Sustainable Energy and Smart Grid Research Group, Department of EEE, BRAC University. {CONTACT_EMAIL}</p>
          {children}
        </div>
        {headings.length > 1 && <aside className="no-print hidden lg:block"><div className="sticky top-28 max-h-[calc(100vh-8rem)] overflow-y-auto"><Contents headings={headings} /></div></aside>}
      </div>
      {related.length > 0 && (
        <section className="no-print bg-gray-50 py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="mb-8 text-2xl font-bold">{relatedTitle}</h2>
            <div className="grid gap-7 md:grid-cols-3">{related.map((r, i) => (
              <Reveal key={r.id} delay={i * 0.08}><Link to={r.to} className="group block">
                <div className={cn('h-52 overflow-hidden rounded-2xl', r.image ? 'bg-primary-100' : 'bg-primary-950')}>{r.image
                  ? <Img size={400} src={r.image} alt="" className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105" />
                  : <img src="/sesg-mark-transparent.svg" alt="" loading="lazy" className="h-full w-full object-contain p-9 transition-transform duration-500 group-hover:scale-105" />}</div>
                <p className="mt-4 text-sm text-gray-600">{r.detail}</p>
                <h3 className="mt-1 text-lg font-bold leading-snug group-hover:text-primary-600">{r.title}</h3>
                <span className="mt-2 inline-flex items-center gap-1 font-semibold text-primary-600">Read<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
              </Link></Reveal>))}</div>
          </div>
        </section>
      )}
    </div>
  );
}
