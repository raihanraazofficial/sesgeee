import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Image as ImageIcon, X } from 'lucide-react';
import { useCollection } from '@/contexts/DataContext';
import { byOrder } from '@/lib/utils';
import { HexBand } from '@/components/Hexagons';
import { Empty, FilterPanel, Img, PageHeader, Reveal } from '@/components/common';

const sized = (url, w) => (url.includes('images.unsplash.com') ? `${url.split('?')[0]}?auto=format&fit=crop&w=${w}&q=80` : url.includes('pexels.com') ? `${url}?auto=compress&w=${w}` : url);

export default function PhotoGallery() {
  const { items } = useCollection('photoGallery');
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const all = items.filter((p) => p.url).sort(byOrder);
  const categories = [...new Set(all.map((p) => p.category).filter(Boolean))];
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const photos = all.filter((p) => (tab === 'all' || p.category === tab) && words.every((w) => `${p.title} ${p.category}`.toLowerCase().includes(w)));
  const [open, setOpen] = useState(null);
  const step = (d) => setOpen((i) => (i + d + photos.length) % photos.length);

  useEffect(() => {
    if (open === null) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(null);
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <>
      <PageHeader title="Photo Gallery" model="gallery" />
      <FilterPanel tabs={[{ id: 'all', name: 'All Photos', count: all.length }, ...categories.map((c) => ({ id: c, name: c, count: all.filter((p) => p.category === c).length }))]} tab={tab} onTab={setTab} search={search} onSearch={setSearch} placeholder="Search photos" />
      <HexBand><div className="shell py-14">
        {photos.length ? (
          // Every fifth photo is large, so the wall has a rhythm. Dense packing fills the gaps.
          <ul className="grid auto-rows-[15rem] grid-flow-dense gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {photos.map((p, i) => {
              const large = i % 5 === 0 && photos.length > 2;
              return (
                <li key={p.id} className={large ? 'sm:col-span-2 lg:row-span-2' : ''}><Reveal className="h-full" delay={(i % 4) * 0.05}>
                  <button type="button" onClick={() => setOpen(i)} className="group relative block h-full w-full overflow-hidden rounded-3xl bg-primary-100 text-left shadow-card transition-shadow duration-300 hover:shadow-lift">
                    <Img size={large ? 1200 : 600} src={sized(p.url, large ? 1200 : 600)} alt="" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    <span className="absolute inset-0 bg-gradient-to-t from-primary-950/90 via-primary-950/30 via-30% to-transparent to-60%" aria-hidden="true" />
                    <span className="absolute inset-x-0 bottom-0 p-5"><span className="text-xs font-semibold text-sun-400">{p.category}</span><strong className={`mt-1 block font-heading font-semibold leading-snug text-white ${large ? 'text-lg sm:text-2xl' : 'line-clamp-2'}`}>{p.title}</strong></span>
                  </button>
                </Reveal></li>
              );
            })}
          </ul>
        ) : <Empty icon={ImageIcon} title="No photos found"><p>Try another word or category.</p><button type="button" className="btn-primary" onClick={() => { setSearch(''); setTab('all'); }}>Show all photos</button></Empty>}
      </div></HexBand>
      <AnimatePresence>
        {open !== null && (
          <motion.div role="dialog" aria-modal="true" aria-label={photos[open].title} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] flex flex-col bg-primary-950/95 text-white" onClick={() => setOpen(null)}>
            <div className="flex items-center justify-between p-4"><p className="font-semibold">{photos[open].title}</p><button autoFocus aria-label="Close" className="grid h-11 w-11 place-items-center"><X /></button></div>
            <div className="flex min-h-0 flex-1 items-center gap-2 px-2 pb-6" onClick={(e) => e.stopPropagation()}>
              <button aria-label="Previous photo" className="grid h-11 w-11 shrink-0 place-items-center" onClick={() => step(-1)}><ChevronLeft /></button>
              <motion.img key={open} initial={{ opacity: 0, rotateY: 25 }} animate={{ opacity: 1, rotateY: 0 }} src={sized(photos[open].url, 1600)} alt={photos[open].title} className="mx-auto max-h-full min-w-0 rounded-xl object-contain" />
              <button aria-label="Next photo" className="grid h-11 w-11 shrink-0 place-items-center" onClick={() => step(1)}><ChevronRight /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
