import React, { useEffect, useRef, useState } from 'react';

/** Safari before 17 and other old browsers draw the scene on the page instead, see World.jsx. */
export const canUseWorker = () => typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && 'transferControlToOffscreen' in HTMLCanvasElement.prototype;

const EVENTS = ['pointermove', 'pointerdown', 'pointerup', 'pointerleave', 'click'];
const plainView = ({ kind, model, areas }) => ({ kind, model, areas: areas?.map(({ id }) => ({ id })) });

/** The page's side of the 3D scene: one canvas, handed to worker.jsx, and the messages between the two. */
export default function WorkerWorld({ view, paused, mobile, still, onFail, className }) {
  const box = useRef(null);
  const worker = useRef(null);
  const now = useRef();
  now.current = { view, paused, onFail };
  const [ready, setReady] = useState(false);
  const [run, setRun] = useState(0); // a new worker and canvas, after the graphics card drops this one

  useEffect(() => {
    const canvas = Object.assign(document.createElement('canvas'), { className: 'block h-full w-full' });
    canvas.style.touchAction = 'pan-y';
    box.current.append(canvas);
    const thread = new Worker(new URL('./worker.jsx', import.meta.url), { type: 'module' });
    worker.current = thread;
    const say = (type, rest, transfer) => thread.postMessage({ type, ...rest }, transfer);
    let restart;
    thread.onerror = () => now.current.onFail();
    thread.onmessage = ({ data }) => {
      if (data.type === 'ready') setReady(true);
      if (data.type === 'open') now.current.view.onOpen?.(data.id);
      if (data.type === 'cursor') document.body.style.cursor = data.on ? 'pointer' : '';
      if (data.type === 'fail') now.current.onFail();
      if (data.type === 'lost') restart = setTimeout(() => { setReady(false); setRun((n) => n + 1); }, 400);
    };
    const { width, height } = box.current.getBoundingClientRect();
    const surface = canvas.transferControlToOffscreen();
    say('start', { surface, width, height, ratio: window.devicePixelRatio, still, mobile, view: plainView(now.current.view), paused: now.current.paused }, [surface]);

    const sizes = new ResizeObserver(([{ contentRect: r }]) => { if (r.width && r.height) say('size', { width: r.width, height: r.height }); });
    sizes.observe(box.current);
    const sight = new IntersectionObserver(([entry]) => say('visible', { yes: entry.isIntersecting }), { rootMargin: '80px' });
    sight.observe(box.current);
    let told = 0;
    const onScroll = () => { if (performance.now() - told > 80) { told = performance.now(); say('scroll'); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    const onPointer = (e) => say('pointer', { event: { name: e.type, offsetX: e.offsetX, offsetY: e.offsetY, clientX: e.clientX, clientY: e.clientY, button: e.button, buttons: e.buttons, pointerId: e.pointerId, pointerType: e.pointerType } });
    EVENTS.forEach((name) => canvas.addEventListener(name, onPointer, { passive: true }));
    return () => {
      clearTimeout(restart);
      sizes.disconnect(); sight.disconnect();
      window.removeEventListener('scroll', onScroll);
      document.body.style.cursor = '';
      thread.terminate();
      canvas.remove();
    };
  }, [run]); // eslint-disable-line

  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    worker.current?.postMessage({ type: 'show', view: plainView(view), paused });
    if (paused) document.body.style.cursor = '';
  }, [view, paused]);

  return <div ref={box} data-scene={ready ? 'moving' : 'starting'} className={`${className} transition-opacity duration-700 ${ready ? 'opacity-100' : 'opacity-0'}`} />;
}
