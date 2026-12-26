import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { X } from 'lucide-react';

const stack = [];

export default function Modal({ title, onClose, children, nested, small, wide }) {
  const box = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const id = {};
    const previous = document.activeElement;
    stack.push(id);
    document.body.style.overflow = 'hidden';
    if (!box.current.contains(document.activeElement)) box.current.focus();
    const onKey = (e) => {
      if (e.defaultPrevented || stack[stack.length - 1] !== id) return; // an open dropdown has already used this key
      if (e.key === 'Escape') close.current();
      if (e.key !== 'Tab') return;
      const items = [...box.current.querySelectorAll('a[href], button:not(:disabled), input, select, textarea, [contenteditable="true"]')].filter((el) => el.offsetParent);
      if (!items.length) return;
      const [first, last] = [items[0], items[items.length - 1]];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === box.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      stack.splice(stack.indexOf(id), 1);
      if (!stack.length) document.body.style.overflow = '';
      previous?.focus?.({ preventScroll: true });
    };
  }, []);

  return createPortal(
    // Portals still bubble React events to the parent, so stop submits and double-clicks here.
    <div className={`fixed inset-0 flex items-center justify-center bg-primary-950/60 p-3 sm:p-6 ${nested ? 'z-[80]' : 'z-[70]'}`} onDoubleClick={(e) => e.stopPropagation()}>
      <motion.div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.2 }} className={`flex max-h-full w-full flex-col overflow-hidden rounded-2xl bg-white shadow-lift focus:outline-none ${small ? 'max-w-lg' : wide ? 'h-full max-w-[96rem]' : 'max-w-5xl'}`}>
        <div className="flex items-center justify-between border-b border-gray-200 py-3 pl-5 pr-3"><h2 className="text-xl font-bold">{title}</h2><button type="button" className="icon-btn" aria-label="Close" onClick={onClose}><X /></button></div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </motion.div>
    </div>,
    document.body,
  );
}
