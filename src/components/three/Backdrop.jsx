import React, { lazy, Suspense, useEffect, useState } from 'react';
import Hexagons from '../Hexagons';
import { useView } from './view';

const World = lazy(() => import('./World'));

// Only asks whether the browser knows WebGL 2. Opening a test context here would freeze the page for a moment.
const canRender = () => typeof WebGL2RenderingContext !== 'undefined' && !navigator.connection?.saveData && !(navigator.deviceMemory <= 1);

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
      // Phones show a picture of the scene at once. The engine downloads quietly once the page has settled, and the scene comes to life in the same place after the first touch or scroll, once the finger rests, so that starting it never makes the scrolling stutter. Below the header there is nothing to start.
      if (mode === 'waiting') { setInstant(true); setMode('poster'); return undefined; }
      const events = ['pointerdown', 'touchstart', 'scroll', 'keydown'];
      let rest;
      const start = () => { clearTimeout(rest); rest = setTimeout(() => { if (window.scrollY < 380) { stop(); live(); } }, 450); };
      const stop = () => events.forEach((e) => window.removeEventListener(e, start));
      events.forEach((e) => window.addEventListener(e, start, { passive: true }));
      const fetchEngine = () => import('./World').catch(() => {});
      const timer = setTimeout(() => (window.requestIdleCallback ? window.requestIdleCallback(fetchEngine, { timeout: 8000 }) : fetchEngine()), 3500);
      return () => { clearTimeout(timer); clearTimeout(rest); stop(); cancel(); };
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
