// 3D Card by Manu Arora (21st.dev/@manuarora700/components/3d-card-effect), adapted:
// plain JSX, no tilt on touch screens or with reduced motion, springs from Motion.
import React from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { cn } from '@/lib/utils';

const CardContext = React.createContext(null);
const spring = { stiffness: 220, damping: 22, mass: 0.6 };

let scrolledAt = 0;
if (typeof window !== 'undefined') window.addEventListener('scroll', () => { scrolledAt = performance.now(); }, { passive: true });
/** While the page moves under a resting pointer, cards must not start tilting: that is what makes scrolling stutter. */
const scrolling = () => performance.now() - scrolledAt < 160;

// Links and buttons must hold still to be clicked, so the card lies flat while the pointer is on one, or
// anywhere in a part marked data-flat. A link that covers most of its card still tilts with it.
const needsFlat = (target, card) => {
  if (target.closest('[data-flat]')) return true;
  const control = target.closest('a, button, input, select, textarea');
  return Boolean(control) && card.contains(control) && control.offsetHeight < card.offsetHeight * 0.4;
};

export const CardContainer = ({ children, className, containerClassName, strength = 9 }) => {
  const still = useReducedMotion();
  const x = useMotionValue(0), y = useMotionValue(0), over = useMotionValue(0);
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-strength, strength]), spring);
  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [strength, -strength]), spring);
  const lift = useSpring(over, spring);
  // Only the card in use is a 3D layer. Dozens of them at once would cost memory and slow the scrolling down.
  const [active, setActive] = React.useState(false);
  const rest = React.useRef(null);
  React.useEffect(() => () => clearTimeout(rest.current), []);
  const leave = () => {
    if (!active) return;
    x.set(0); y.set(0); over.set(0);
    clearTimeout(rest.current);
    rest.current = setTimeout(() => setActive(false), 700); // after it has settled
  };
  const move = (e) => {
    if (still || e.pointerType !== 'mouse' || scrolling()) return;
    if (needsFlat(e.target, e.currentTarget)) { leave(); return; }
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left) / r.width - 0.5);
    y.set((e.clientY - r.top) / r.height - 0.5);
    over.set(1);
    clearTimeout(rest.current);
    if (!active) setActive(true);
  };
  return (
    <CardContext.Provider value={lift}>
      <div className={containerClassName} style={{ perspective: 1000 }} onPointerMove={move} onPointerLeave={leave}>
        <motion.div className={cn('h-full', className)} style={{ rotateX, rotateY, transformStyle: active ? 'preserve-3d' : 'flat' }}>{children}</motion.div>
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
