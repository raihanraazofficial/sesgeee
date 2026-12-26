// 3D Card by Manu Arora (21st.dev/@manuarora700/components/3d-card-effect), adapted:
// plain JSX, no tilt on touch screens or with reduced motion, springs from Motion.
import React from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { cn } from '@/lib/utils';

const CardContext = React.createContext(null);
const spring = { stiffness: 220, damping: 22, mass: 0.6 };

export const CardContainer = ({ children, className, containerClassName, strength = 9 }) => {
  const still = useReducedMotion();
  const x = useMotionValue(0), y = useMotionValue(0), over = useMotionValue(0);
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-strength, strength]), spring);
  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [strength, -strength]), spring);
  const lift = useSpring(over, spring);
  const move = (e) => {
    if (still || e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left) / r.width - 0.5);
    y.set((e.clientY - r.top) / r.height - 0.5);
    over.set(1);
  };
  const leave = () => { x.set(0); y.set(0); over.set(0); };
  return (
    <CardContext.Provider value={lift}>
      <div className={containerClassName} style={{ perspective: 1000 }} onPointerMove={move} onPointerLeave={leave}>
        <motion.div className={cn('h-full', className)} style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}>{children}</motion.div>
      </div>
    </CardContext.Provider>
  );
};

/** Floats towards the viewer while its card is hovered. */
export const CardItem = ({ children, className, translateZ = 0, ...rest }) => {
  const lift = React.useContext(CardContext);
  const z = useTransform(lift, [0, 1], [0, translateZ]);
  return <motion.div className={className} style={{ z, transformStyle: 'preserve-3d' }} {...rest}>{children}</motion.div>;
};
