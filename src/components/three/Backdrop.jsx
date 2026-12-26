import React, { lazy, Suspense, useEffect, useState } from 'react';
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
  const [mode, setMode] = useState('waiting');
  const wanted = Boolean(view);
  useEffect(() => { if (view) setLast(view); }, [view]);
  useEffect(() => {
    if (!wanted || mode !== 'waiting') return undefined;
    if (!canRender()) { setMode('still'); return undefined; }
    // Let the entrance animations of the text finish first.
    let idle;
    const timer = setTimeout(() => {
      if (window.requestIdleCallback) idle = window.requestIdleCallback(() => setMode('live'), { timeout: 800 }); else setMode('live');
    }, 350);
    return () => { clearTimeout(timer); if (idle) window.cancelIdleCallback(idle); };
  }, [wanted, mode]);

  const shown = view || last;
  if (!shown) return null;
  return (
    <div className={`absolute inset-x-0 top-0 overflow-hidden bg-primary-950 ${shown.height} ${view ? '' : 'invisible'}`} aria-hidden="true">
      {mode === 'still' && <img src="/scene.webp" alt="" className="absolute bottom-0 right-0 w-full object-contain opacity-80 lg:w-3/5" />}
      {mode === 'live' && <Suspense fallback={null}><World view={shown} paused={!view} onFail={() => setMode('still')} className={`absolute inset-x-0 bottom-0 ${shown.full ? 'top-0' : 'top-20'}`} /></Suspense>}
    </div>
  );
}
