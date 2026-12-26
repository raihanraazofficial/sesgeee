import React, { lazy, Suspense, useEffect, useState } from 'react';
import Hexagons from '../Hexagons';
import { useView } from './view';
import WorkerWorld, { canUseWorker } from './WorkerWorld';

const World = lazy(() => import('./World'));
const isPhone = () => window.matchMedia('(max-width: 767px), (pointer: coarse)').matches;
const wantsStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Only asks whether the browser knows WebGL 2. Opening a test context here would freeze the page for a moment.
const canRender = () => typeof WebGL2RenderingContext !== 'undefined' && !navigator.connection?.saveData && !(navigator.deviceMemory <= 1);

/**
 * The dark band behind page headers. The 3D engine starts with the page, on phones too, and the
 * pieces arrive one after another. Data-saver connections and devices without WebGL get a still picture.
 */
export default function Backdrop() {
  const view = useView();
  const [last, setLast] = useState(view);
  const [mode, setMode] = useState('waiting'); // waiting, live (in a worker), page (on the page itself) or still
  const [device] = useState(() => ({ mobile: isPhone(), still: wantsStill() }));
  const wanted = Boolean(view);
  useEffect(() => { if (view) setLast(view); }, [view]);
  useEffect(() => {
    if (!wanted || mode !== 'waiting') return undefined;
    if (!canRender()) { setMode('still'); return undefined; }
    if (canUseWorker()) { setMode('live'); return undefined; }
    // On the page itself the engine waits until the text has made its entrance
    let idle;
    const timer = setTimeout(() => { idle = window.requestIdleCallback ? window.requestIdleCallback(() => setMode('page'), { timeout: 500 }) : setTimeout(() => setMode('page'), 60); }, 350);
    return () => { clearTimeout(timer); if (idle && window.requestIdleCallback) window.cancelIdleCallback(idle); };
  }, [wanted, mode]);

  const shown = view || last;
  if (!shown) return null;
  const name = shown.kind === 'grid' ? 'grid' : shown.model === 'hub' ? 'research' : shown.model; // a research area added later has no picture of its own
  const scene = { ...device, view: shown, paused: !view, className: `absolute inset-x-0 bottom-0 ${shown.full ? 'top-0' : 'top-20'}` };
  return (
    <div className={`absolute inset-x-0 top-0 overflow-hidden bg-primary-950 ${shown.height} ${view ? '' : 'invisible'}`} aria-hidden="true">
      {mode === 'still' && (
        <picture>
          {/* Taken from the moving scene. The object sits at the same share of the width in both, so the picture and the scene cover each other on any screen. */}
          <source media="(min-width: 1024px)" srcSet={`/posters/wide/${name}.webp`} />
          <img src={`/posters/${name}.webp`} alt="" fetchpriority="high" className={`absolute inset-x-0 bottom-0 w-full object-cover ${shown.full ? 'h-full' : 'h-[calc(100%-5rem)]'} ${shown.kind === 'grid' ? 'lg:object-[69%_50%]' : 'lg:object-[74%_50%]'}`} />
        </picture>
      )}
      {mode === 'live' && <WorkerWorld {...scene} onFail={() => setMode('page')} />}
      {mode === 'page' && <Suspense fallback={null}><World {...scene} onFail={() => setMode('still')} /></Suspense>}
      <Hexagons />
    </div>
  );
}
