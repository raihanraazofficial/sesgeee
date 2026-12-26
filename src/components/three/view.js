import { useLayoutEffect, useSyncExternalStore } from 'react';

// Which 3D scene the current page wants behind its header. One canvas in the layout draws it,
// so moving between pages never starts a new 3D engine.
let view = null;
const listeners = new Set();
const set = (next) => { view = next; listeners.forEach((l) => l()); };
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };

export const useView = () => useSyncExternalStore(subscribe, () => view);

export const useScene = (scene, deps) => {
  useLayoutEffect(() => {
    set(scene);
    return () => { if (view === scene) set(null); };
  }, deps); // eslint-disable-line
};
