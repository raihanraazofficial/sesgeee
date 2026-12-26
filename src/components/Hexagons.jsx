import React from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

const HEX = { clipPath: 'polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)' };
const SHAPES = [
  '-left-32 -top-10 w-72 bg-primary-600/40 sm:w-[26rem] lg:-left-40',
  'left-[7.5rem] top-[9.5rem] w-44 bg-primary-600/25 sm:left-[13.5rem] sm:top-[11rem] sm:w-60 lg:left-[12.5rem]',
  '-bottom-20 -left-12 w-36 bg-sun-400/15 sm:-bottom-24 sm:w-52',
];

/** Large hexagons on the left of dark bands, the same shapes as the admin banners. `behind` puts them under a section's content; the section needs "relative isolate overflow-hidden". */
export default function Hexagons({ behind }) {
  return SHAPES.map((c, i) => (
    <motion.span key={c} aria-hidden="true" className={cn('absolute aspect-[1.14] print:hidden', c, behind && 'pointer-events-none -z-10')} style={HEX} initial={behind ? false : { opacity: 0, x: -60 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.9, delay: i * 0.12, ease: 'easeOut' }} />
  ));
}
