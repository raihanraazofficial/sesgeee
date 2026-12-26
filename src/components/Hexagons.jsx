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

// Pale versions for white and light grey sections: a large pair at the top on one side, a smaller pair near the bottom on the other.
const TOP = [['-top-16 w-64 bg-primary-600/[0.08] sm:w-[25rem]', '-right-28 sm:-right-36', '-left-28 sm:-left-36'], ['top-[9.5rem] w-32 bg-sun-400/25 sm:top-[13.5rem] sm:w-48', 'right-[4.5rem] sm:right-[11.5rem]', 'left-[4.5rem] sm:left-[11.5rem]']];
const BOTTOM = [['bottom-24 w-52 bg-primary-600/[0.08] sm:w-80', '-left-24 sm:-left-32', '-right-24 sm:-right-32'], ['bottom-6 w-24 bg-primary-600/[0.06] sm:w-36', 'left-16 sm:left-36', 'right-16 sm:right-36']];

/** A light section with hexagons behind its content. `flip` starts on the left instead of the right, so that neighbouring sections alternate. */
export const HexBand = ({ as: Tag = 'div', flip, className, children, ...rest }) => (
  <Tag className={cn('later relative isolate overflow-clip', className)} {...rest}>
    {[...TOP, ...BOTTOM].map(([shape, right, left]) => <span key={shape} aria-hidden="true" className={cn('pointer-events-none absolute -z-10 aspect-[1.14] print:hidden', shape, flip ? left : right)} style={HEX} />)}
    {children}
  </Tag>
);
