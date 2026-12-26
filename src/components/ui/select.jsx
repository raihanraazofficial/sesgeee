// Built on Radix Select (the base of the shadcn/ui select): arrow keys, typing to jump, touch and screen readers all work.
import React, { useEffect, useRef, useState } from 'react';
import * as Radix from '@radix-ui/react-select';
import { motion } from 'motion/react';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';

const HEX = { clipPath: 'polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)' };
const NONE = '__none__'; // Radix keeps the empty string for "nothing chosen", so an empty option travels under this name

const FOCUS = 'focus:outline-none focus-visible:ring-4 focus-visible:ring-primary-100 focus-visible:ring-offset-0 data-[state=open]:border-primary-600 data-[state=open]:ring-4 data-[state=open]:ring-primary-100';

// The panel unrolls from the box and its rows follow one after another; closing rolls it back up.
// The clip stays open wider than the panel so that its shadow is never cut.
const CLOSE_MS = 170;
const PANEL = {
  hidden: { clipPath: 'inset(-4% -20% 100% -20%)', opacity: 0, y: -10 },
  shown: { clipPath: 'inset(-4% -20% -40% -20%)', opacity: 1, y: 0, transition: { clipPath: { duration: 0.42, ease: [0.22, 1, 0.36, 1] }, y: { duration: 0.42, ease: [0.22, 1, 0.36, 1] }, opacity: { duration: 0.14 }, delayChildren: 0.05, staggerChildren: 0.025 } },
  gone: { clipPath: 'inset(-4% -20% 100% -20%)', opacity: 0, y: -8, transition: { duration: CLOSE_MS / 1000, ease: [0.4, 0, 1, 1] } },
};
const ROW = { hidden: { opacity: 0, y: -10 }, shown: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] } } };

/** options: [[value, name], ...]. The panel floats above everything, so cards and dialogs never cut it off. */
function Dropdown({ options, value, onChange, disabled, required, placeholder = 'Choose', className, children, ...trigger }) {
  const list = options.map(([v, name]) => [String(v), name]);
  const none = list.find(([v]) => v === '');
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  // Radix removes the panel at once, so it is told a moment later, after the closing animation.
  const change = (next) => {
    if (next) { clearTimeout(timer.current); setClosing(false); setOpen(true); return; }
    if (closing) return;
    setClosing(true);
    timer.current = setTimeout(() => { setOpen(false); setClosing(false); }, CLOSE_MS);
  };
  return (
    <Radix.Root open={open} onOpenChange={change} value={String(value ?? '')} onValueChange={(v) => onChange(v === NONE ? '' : v)} disabled={disabled} required={required}>
      <Radix.Trigger className={cn('group select-none text-left transition-[border-color,box-shadow] duration-200 disabled:cursor-not-allowed disabled:opacity-60', FOCUS, className)} {...trigger}>
        {children}
        <span className="block min-w-0 flex-1 truncate"><Radix.Value placeholder={none?.[1] || placeholder} /></span>
        <ChevronDown className="h-5 w-5 shrink-0 text-primary-500 transition-transform duration-300 " style={{ transform: open && !closing ? 'rotate(180deg)' : 'none' }} aria-hidden="true" />
      </Radix.Trigger>
      <Radix.Portal>
        <Radix.Content asChild position="popper" sideOffset={8} collisionPadding={12}>
          <motion.div variants={PANEL} initial="hidden" animate={closing ? 'gone' : 'shown'}
            className="z-[90] flex max-h-[min(24rem,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)] max-w-[calc(100vw-1.5rem)] select-none flex-col overflow-hidden rounded-2xl border border-primary-100 bg-white text-gray-800 shadow-[0_24px_60px_-16px_rgb(21_30_75_/_0.4)]">
            <Radix.ScrollUpButton className="grid h-7 place-items-center text-primary-500"><ChevronUp className="h-4 w-4" /></Radix.ScrollUpButton>
            <Radix.Viewport className="p-2">
              {list.map(([v, name]) => (
                <motion.div key={v} variants={ROW}><Radix.Item value={v || NONE} className="group/item relative flex min-h-[40px] cursor-pointer select-none items-center gap-3 rounded-xl py-1.5 pl-3.5 pr-3 text-[0.95rem] font-medium leading-snug outline-none focus-visible:ring-0 focus-visible:ring-offset-0 [@media(pointer:coarse)]:min-h-[46px] transition-colors duration-100 data-[highlighted]:bg-primary-50 data-[highlighted]:text-primary-800 data-[state=checked]:bg-primary-600 data-[state=checked]:font-semibold data-[state=checked]:text-white data-[highlighted]:data-[state=checked]:bg-primary-700">
                  <span className="min-w-0 flex-1"><Radix.ItemText>{name}</Radix.ItemText></span>
                  <span className="grid h-5 w-[1.4rem] shrink-0 place-items-center" aria-hidden="true"><Radix.ItemIndicator className="grid h-5 w-[1.4rem] place-items-center bg-sun-400 text-primary-950" style={HEX}><Check className="h-3 w-3" strokeWidth={3.5} /></Radix.ItemIndicator></span>
                </Radix.Item></motion.div>
              ))}
            </Radix.Viewport>
            <Radix.ScrollDownButton className="grid h-7 place-items-center text-primary-500"><ChevronDown className="h-4 w-4" /></Radix.ScrollDownButton>
          </motion.div>
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}

/** For filter panels: the label sits inside the box. */
export function Select({ label, active, options, value, ...rest }) {
  const id = React.useId();
  return (
    <div className="relative min-w-[9.5rem] flex-1">
      <span id={id} className="pointer-events-none absolute left-[1.1rem] top-2.5 z-[1] text-xs font-medium text-gray-600">{label}</span>
      <Dropdown {...rest} options={options} value={value} aria-label={`${label}: ${options.find(([v]) => String(v) === String(value))?.[1] ?? ''}`}
        className={cn('flex h-[3.85rem] w-full items-center gap-2 rounded-xl border-2 bg-white pb-1 pl-4 pr-3.5 pt-5 font-semibold text-primary-950 hover:border-primary-400', active ? 'border-primary-600' : 'border-gray-200')} />
    </div>
  );
}

/** For forms: looks like the other fields. Give it an id and a label with htmlFor. */
export const SelectField = ({ className, ...rest }) => <Dropdown {...rest} className={cn('field flex min-h-[2.9rem] items-center gap-2 hover:border-primary-400', className)} />;
