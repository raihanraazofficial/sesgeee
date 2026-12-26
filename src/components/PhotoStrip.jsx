import React, { useEffect, useRef, useState } from 'react';
import { useAnimationFrame, useInView, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight, Images, Pause, Play } from 'lucide-react';
import Modal from './Modal';

const SPEED = 45; // pixels a second

/** The photos of an article in one row that keeps moving by itself. It waits while somebody points at it, swipes or uses the keyboard. */
export default function PhotoStrip({ photos }) {
  const view = useRef(null), first = useRef(null), place = useRef(0), held = useRef(false), wait = useRef(0);
  const still = useReducedMotion();
  const seen = useInView(view, { margin: '100px' });
  const [playing, setPlaying] = useState(true);
  const [copies, setCopies] = useState(2);
  const [length, setLength] = useState(0); // width of one round of photos
  const [open, setOpen] = useState(null);
  const moves = playing && !still;

  useEffect(() => {
    const measure = () => {
      const round = first.current.offsetWidth;
      setLength(round);
      if (round) setCopies(Math.min(8, Math.ceil(view.current.clientWidth / round) + 1));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(first.current);
    observer.observe(view.current);
    return () => observer.disconnect();
  }, [photos]);

  useAnimationFrame((_, delta) => {
    const box = view.current;
    if (!box || !length || !seen) return;
    // Somebody scrolled it by hand: go on from there.
    if (Math.abs(box.scrollLeft - place.current) > 2) place.current = box.scrollLeft;
    if (!moves || held.current || open !== null || performance.now() < wait.current) return;
    place.current += (SPEED * Math.min(delta, 60)) / 1000;
    if (place.current >= length) place.current -= length;
    box.scrollLeft = place.current;
  });

  const step = (way) => {
    const box = view.current;
    if (way < 0 && box.scrollLeft < 40) box.scrollLeft += length; // the same photos, one round further
    wait.current = performance.now() + 2500;
    box.scrollBy({ left: way * Math.min(box.clientWidth * 0.7, 420), behavior: still ? 'auto' : 'smooth' });
  };
  const hold = () => { held.current = true; }, release = () => { held.current = false; wait.current = performance.now() + 600; };
  const button = 'grid h-11 w-11 place-items-center rounded-xl bg-primary-50 text-primary-700 transition-colors hover:bg-primary-600 hover:text-white';
  const shown = open === null ? null : photos[open];
  const turn = (way) => setOpen((n) => (n + way + photos.length) % photos.length);
  return (
    <section aria-label="Photos" className="photo-strip mt-14">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-3 text-2xl font-bold sm:text-[1.75rem]"><Images className="h-7 w-7 text-primary-600" aria-hidden="true" />Photos</h2>
        <div className="no-print flex gap-2">
          <button type="button" className={button} aria-label="Previous photos" onClick={() => step(-1)}><ChevronLeft className="h-5 w-5" /></button>
          {!still && <button type="button" className={button} aria-label={playing ? 'Stop the moving photos' : 'Let the photos move'} onClick={() => setPlaying(!playing)}>{playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}</button>}
          <button type="button" className={button} aria-label="Next photos" onClick={() => step(1)}><ChevronRight className="h-5 w-5" /></button>
        </div>
      </div>
      <div ref={view} className="photo-row flex overflow-x-auto rounded-2xl" onPointerEnter={(e) => e.pointerType === 'mouse' && hold()} onPointerLeave={release} onTouchStart={hold} onTouchEnd={release} onTouchCancel={release} onFocus={(e) => e.target.matches(':focus-visible') && hold()} onBlur={release}>
        {Array.from({ length: copies }, (_, round) => (
          <ul key={round} ref={round ? undefined : first} aria-hidden={round > 0 || undefined} className={`flex shrink-0 gap-4 pr-4 ${round ? 'no-print' : ''}`}>{photos.map((photo, i) => (
            <li key={photo.src.slice(0, 200) + i} className="shrink-0"><button type="button" tabIndex={round ? -1 : 0} aria-label={photo.alt ? `Enlarge: ${photo.alt}` : `Enlarge photo ${i + 1}`} onClick={() => setOpen(i)} className="group block h-52 overflow-hidden rounded-2xl bg-primary-100 sm:h-72">
              <img src={photo.src} alt="" loading={round ? 'lazy' : undefined} decoding="async" draggable={false} className="h-full w-auto min-w-[8rem] max-w-[82vw] object-cover transition-transform duration-500 group-hover:scale-[1.04] sm:max-w-[34rem]" />
            </button></li>
          ))}</ul>
        ))}
      </div>
      {shown && (
        <Modal wide title={`Photo ${open + 1} of ${photos.length}`} onClose={() => setOpen(null)}>
          <figure className="flex h-full flex-col bg-primary-950" onKeyDown={(e) => { if (e.key === 'ArrowLeft') turn(-1); if (e.key === 'ArrowRight') turn(1); }}>
            <div className="relative min-h-0 flex-1">
              <img src={shown.src} alt={shown.alt} className="absolute inset-0 h-full w-full object-contain p-3" />
              {photos.length > 1 && [[-1, 'Previous photo', ChevronLeft, 'left-3'], [1, 'Next photo', ChevronRight, 'right-3']].map(([way, name, Icon, side]) => (
                <button key={name} type="button" aria-label={name} onClick={() => turn(way)} className={`absolute top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-primary-950/70 text-white ring-1 ring-white/30 hover:bg-primary-600 ${side}`}><Icon className="h-6 w-6" /></button>
              ))}
            </div>
            {shown.alt && <figcaption className="px-5 py-3 text-center text-white">{shown.alt}</figcaption>}
          </figure>
        </Modal>
      )}
    </section>
  );
}
