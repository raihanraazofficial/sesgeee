import React, { lazy, Suspense, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { useView } from './view';

const World = lazy(() => import('./World'));

// Only asks whether the browser knows WebGL 2. Opening a test context here would freeze the page for a moment.
const canRender = () => typeof WebGL2RenderingContext !== 'undefined' && !navigator.connection?.saveData && !(navigator.deviceMemory <= 1);

// Large hexagons on the left, the same shapes as the admin banners
const HEX = { clipPath: 'polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)' };
const SHAPES = [
  '-left-32 -top-10 w-72 bg-primary-600/40 sm:w-[26rem] lg:-left-40',
  'left-[7.5rem] top-[9.5rem] w-44 bg-primary-600/25 sm:left-[13.5rem] sm:top-[11rem] sm:w-60 lg:left-[12.5rem]',
  '-bottom-20 -left-12 w-36 bg-sun-400/15 sm:-bottom-24 sm:w-52',
];
const Hexagons = () => SHAPES.map((c, i) => (
  <motion.span key={c} className={`absolute aspect-[1.14] ${c}`} style={HEX} initial={{ opacity: 0, x: -60 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.9, delay: i * 0.12, ease: 'easeOut' }} />
));

/**
 * The dark band behind page headers. The 3D engine loads after the page itself is ready, so text
 * and photos never wait for it. Data-saver connections and devices without WebGL get a still picture.
 */
export default function Backdrop() {
  const view = useView();
  const [last, setLast] = useState(view);
  const [mode, setMode] = useState('waiting'); // waiting, poster, live or still
  const [instant, setInstant] = useState(false); // the poster already showed the finished scene, so skip its entrance
  const wanted = Boolean(view);
  useEffect(() => { if (view) setLast(view); }, [view]);
  useEffect(() => {
    if (!wanted || !['waiting', 'poster'].includes(mode)) return undefined;
    if (!canRender()) { setMode('still'); return undefined; }
    let idle;
    const live = () => { idle = window.requestIdleCallback ? window.requestIdleCallback(() => setMode('live'), { timeout: 500 }) : setTimeout(() => setMode('live'), 60); };
    const cancel = () => { if (idle && window.requestIdleCallback) window.cancelIdleCallback(idle); };
    if (window.matchMedia('(max-width: 767px), (pointer: coarse)').matches) {
      // Phones show a picture of the scene at once. It comes to life in the same place at the first touch or scroll, or by itself shortly after the page has loaded.
      if (mode === 'waiting') { setInstant(true); setMode('poster'); return undefined; }
      const events = ['pointerdown', 'touchstart', 'scroll', 'keydown'];
      const start = () => { stop(); live(); };
      const stop = () => events.forEach((e) => window.removeEventListener(e, start));
      events.forEach((e) => window.addEventListener(e, start, { passive: true }));
      const timer = setTimeout(start, 1800);
      return () => { clearTimeout(timer); stop(); cancel(); };
    }
    const timer = setTimeout(live, 350); // after the text has made its entrance
    return () => { clearTimeout(timer); cancel(); };
  }, [wanted, mode]);

  const shown = view || last;
  // On phones index.html already put the home picture on screen. Reuse it; other pages bring their own.
  const [first] = useState(() => document.getElementById('first-poster'));
  const reuse = first?.isConnected && shown?.kind === 'grid' && wanted;
  useEffect(() => { if (first && view && view.kind !== 'grid') first.remove(); }, [first, view]);
  if (!shown) return null;
  return (
    <div className={`absolute inset-x-0 top-0 overflow-hidden ${reuse ? '' : 'bg-primary-950'} ${shown.height} ${view ? '' : 'invisible'}`} aria-hidden="true">
      {mode !== 'waiting' && !reuse && (instant || mode === 'still') && <img src={`/posters/${shown.kind === 'grid' ? 'grid' : shown.model}.webp`} alt="" className={`absolute inset-x-0 bottom-0 w-full object-cover ${shown.full ? 'h-full' : 'h-[calc(100%-5rem)]'} ${mode === 'still' ? 'lg:left-auto lg:w-1/2 lg:object-contain' : ''}`} />}
      {mode === 'live' && <Suspense fallback={null}><World view={shown} instant={instant} paused={!view} onFail={() => setMode('still')} className={`absolute inset-x-0 bottom-0 ${shown.full ? 'top-0' : 'top-20'}`} /></Suspense>}
      <Hexagons />
    </div>
  );
}
