import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useCollection } from '@/contexts/DataContext';
import { byOrder } from '@/lib/utils';
import { CardContainer } from '@/components/ui/3d-card';
import { Img, PageHeader } from '@/components/common';

const sized = (url, w) => (url.includes('images.unsplash.com') ? `${url.split('?')[0]}?auto=format&fit=crop&w=${w}&q=80` : url.includes('pexels.com') ? `${url}?auto=compress&w=${w}` : url);

export default function PhotoGallery() {
  const { items } = useCollection('photoGallery');
  const photos = items.filter((p) => p.url).sort(byOrder);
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
      <section className="shell grid gap-6 py-14 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {photos.map((p, i) => (
          <CardContainer key={p.id}>
            <button onClick={() => setOpen(i)} className="card block w-full overflow-hidden text-left">
              <Img src={sized(p.url, 600)} alt={p.title} className="aspect-square w-full object-cover" />
              <span className="block p-4"><strong className="block text-primary-950">{p.title}</strong><span className="text-sm text-gray-600">{p.category}</span></span>
            </button>
          </CardContainer>
        ))}
      </section>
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
