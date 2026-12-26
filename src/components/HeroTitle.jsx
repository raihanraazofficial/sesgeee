import React from 'react';
import { Link } from 'react-router-dom';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

const LINE = [['Sustainable', 'Energy', '&'], ['Smart', 'Grid', 'Research']];

/** Words swing up from the floor one by one, then current runs through the yellow ones. */
export const HeroTitle = ({ className }) => (
  <h1 className={className} aria-label="Sustainable Energy & Smart Grid Research" style={{ perspective: 900 }}>
    {LINE.flat().map((word, i) => {
      const powered = i >= LINE[0].length;
      return (
        <React.Fragment key={word}>
          <span aria-hidden="true" className="word" style={{ animationDelay: `${0.05 + i * 0.09}s` }}
          ><span className={cn('inline-block', powered && 'powered')} style={powered ? { animationDelay: `${1.5 + (i - 3) * 0.22}s` } : undefined}>{word}</span></span>{' '}
        </React.Fragment>
      );
    })}
  </h1>
);

const MotionLink = motion.create(Link);

/** Button that leans towards the pointer and presses in when clicked. */
export const HeroButton = ({ to, children, delay, className }) => {
  const still = useReducedMotion();
  const x = useMotionValue(0), y = useMotionValue(0);
  const spring = { stiffness: 260, damping: 16 };
  const sx = useSpring(x, spring), sy = useSpring(y, spring);
  const rotateY = useTransform(sx, [-12, 12], [-16, 16]);
  const rotateX = useTransform(sy, [-8, 8], [16, -16]);
  const move = (e) => {
    if (still || e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set(((e.clientX - r.left) / r.width - 0.5) * 24);
    y.set(((e.clientY - r.top) / r.height - 0.5) * 16);
  };
  return (
    <motion.span className="inline-block" style={{ perspective: 600 }} initial={{ opacity: 0, y: 40, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 140, damping: 14, delay }}
      onPointerMove={move} onPointerLeave={() => { x.set(0); y.set(0); }}>
      <MotionLink to={to} className={cn('hero-btn btn group relative overflow-hidden px-6 py-3 text-base', className)} style={{ x: sx, y: sy, rotateX, rotateY }} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
        <span className="relative">{children}</span><ArrowRight className="relative h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" />
      </MotionLink>
    </motion.span>
  );
};
