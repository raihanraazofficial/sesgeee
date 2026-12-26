// Heavy extras from other companies (maps, calendars, statistics) wait until somebody really uses the page.
const EVENTS = ['pointermove', 'pointerdown', 'touchstart', 'scroll', 'keydown'];
let used = false;
const waiting = new Set();
const use = () => { used = true; EVENTS.forEach((e) => window.removeEventListener(e, use)); waiting.forEach((run) => run()); waiting.clear(); };
if (typeof window !== 'undefined') EVENTS.forEach((e) => window.addEventListener(e, use, { passive: true }));

/** Calls run at the first movement, touch, scroll or key, or at once if that has already happened. Returns a way to cancel. */
export const onFirstUse = (run) => {
  if (used) { run(); return () => {}; }
  waiting.add(run);
  return () => waiting.delete(run);
};
