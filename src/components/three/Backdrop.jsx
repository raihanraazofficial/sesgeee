import React, { lazy, Suspense, useEffect, useState } from 'react';
import Hexagons from '../Hexagons';
import { useView } from './view';

const World = lazy(() => import('./World'));

// Only asks whether the browser knows WebGL 2. Opening a test context here would freeze the page for a moment.
const canRender = () => typeof WebGL2RenderingContext !== 'undefined' && !navigator.connection?.saveData && !(navigator.deviceMemory <= 1);

/** Downloads the engine quietly once the page is complete. Nothing runs yet, so it costs the page no time, and the first touch starts the scene almost at once. */
const fetchEngine = () => {
  const slow = /2g|3g/.test(navigator.connection?.effectiveType || '');
  if (!window.engineAddress || slow || document.querySelector('link[data-engine]')) return;
  const link = Object.assign(document.createElement('link'), { rel: 'prefetch', as: 'script', href: window.engineAddress });
  link.dataset.engine = '';
  document.head.append(link);
};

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
    if (window.matchMedia('(max-width: 767px), (min-width: 1024px), (pointer: coarse)').matches) {
      // A picture of the scene shows at once. The engine (1 MB) is only downloaded when it is wanted: the scene comes to life in the same place after the
      // first touch, scroll or movement of the mouse, once that rests, so that starting it never makes the page stutter. Below the header there is nothing to start.
      if (mode === 'waiting') { setInstant(true); setMode('poster'); return undefined; }
      let rest;
      const ahead = setTimeout(fetchEngine, 2500);
      const start = () => { if (window.scrollY < 380) { stop(); live(); } else rest = null; };
      const onScroll = () => { clearTimeout(rest); rest = setTimeout(start, 250); };
      const onUse = () => { if (!rest) rest = setTimeout(start, 120); };
      const uses = ['pointermove', 'pointerdown', 'touchstart', 'keydown'];
      const stop = () => { window.removeEventListener('scroll', onScroll); uses.forEach((e) => window.removeEventListener(e, onUse)); };
      window.addEventListener('scroll', onScroll, { passive: true });
      uses.forEach((e) => window.addEventListener(e, onUse, { passive: true }));
      return () => { clearTimeout(ahead); clearTimeout(rest); stop(); cancel(); };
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
  const name = shown.kind === 'grid' ? 'grid' : shown.model;
  return (
    <div className={`absolute inset-x-0 top-0 overflow-hidden ${reuse ? '' : 'bg-primary-950'} ${shown.height} ${view ? '' : 'invisible'}`} aria-hidden="true">
      {mode !== 'waiting' && !reuse && (instant || mode === 'still') && (
        <picture>
          {/* Taken from the moving scene. The object sits at the same share of the width in both, so the picture and the scene cover each other on any screen. */}
          <source media="(min-width: 1024px)" srcSet={`/posters/wide/${name}.webp`} />
          <img src={`/posters/${name}.webp`} alt="" fetchpriority="high" className={`absolute inset-x-0 bottom-0 w-full object-cover ${shown.full ? 'h-full' : 'h-[calc(100%-5rem)]'} ${shown.kind === 'grid' ? 'lg:object-[69%_50%]' : 'lg:object-[74%_50%]'}`} />
        </picture>
      )}
      {mode === 'live' && <Suspense fallback={null}><World view={shown} instant={instant} paused={!view} onFail={() => setMode('still')} className={`absolute inset-x-0 bottom-0 ${shown.full ? 'top-0' : 'top-20'}`} /></Suspense>}
      <Hexagons />
    </div>
  );
}
