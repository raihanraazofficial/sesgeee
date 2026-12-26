import React, { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { host } from './host';
import Stage, { canvasSettings, Guard } from './Stage';

/** The scene drawn by the page itself, for browsers that cannot draw in a worker (see WorkerWorld.jsx). */
export default function World({ view, paused, mobile, still, onFail, className }) {
  const box = useRef(null);
  const [ready, setReady] = useState(false);
  const [run, setRun] = useState(0); // new key = new canvas, after the graphics card drops this one
  const [settings] = useState(() => canvasSettings(mobile));
  host.still = still;
  useEffect(() => {
    host.cursor = (on) => { document.body.style.cursor = on ? 'pointer' : 'auto'; };
    const onScroll = () => { host.scrolledAt = performance.now(); };
    const observer = new IntersectionObserver(([entry]) => { host.visible = entry.isIntersecting; }, { rootMargin: '80px' });
    observer.observe(box.current);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { observer.disconnect(); window.removeEventListener('scroll', onScroll); };
  }, []);
  return (
    <div ref={box} className={`${className} transition-opacity duration-700 ${ready ? 'opacity-100' : 'opacity-0'}`}>
      <Guard onFail={onFail}>
        <Canvas
          key={run} {...settings} frameloop={ready && !paused ? 'demand' : 'never'}
          resize={{ scroll: false }} // otherwise the canvas measures and redraws itself on every scroll step
          onCreated={({ gl }) => { gl.debug.checkShaderErrors = import.meta.env.DEV; gl.domElement.addEventListener('webglcontextlost', () => setTimeout(() => { if (box.current) { setReady(false); setRun((n) => n + 1); } }, 400), { once: true }); }}
          style={{ touchAction: 'pan-y' }}
        >
          <Stage view={view} paused={paused} mobile={mobile} onReady={() => setReady(true)} />
        </Canvas>
      </Guard>
    </div>
  );
}
