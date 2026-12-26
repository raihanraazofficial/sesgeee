import React, { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_SETTINGS, HOME_SLIDES, RESEARCH_AREAS } from '../data/defaults';
import { takeEarlyNews } from '../data/newsQuery';
import * as publicStore from '../data/publicStore';
import { keepTrying } from '../lib/retry';

const DataContext = createContext(null);

// Visitors read without Firebase. Its code is only fetched in the admin panel and when somebody writes a comment.
const store = () => import('../data/store');
const inAdmin = () => window.location.pathname.startsWith('/admin');

const EMPTY = { people: [], publications: [], projects: [], achievements: [], news: [], notes: [], certificates: [], comments: [], photoGallery: [], homeSlides: HOME_SLIDES };

// Public lists are remembered on the device, so a returning visitor sees them at once while fresh ones load.
// Never used in the admin panel, where editing an old copy could undo somebody's change.
const REMEMBERED = ['news', 'people', 'publications', 'projects', 'achievements'];
const recall = () => {
  const found = {};
  if (inAdmin()) return found;
  REMEMBERED.forEach((type) => {
    try { const items = JSON.parse(localStorage.getItem(`sesg:${type}`)); if (Array.isArray(items) && items.length) found[type] = items; } catch { /* storage blocked or damaged */ }
  });
  return found;
};
const remember = (type, items) => {
  if (!REMEMBERED.includes(type)) return;
  try { const text = JSON.stringify(items); if (text.length < 600_000) localStorage.setItem(`sesg:${type}`, text); else localStorage.removeItem(`sesg:${type}`); } catch { /* storage blocked or full */ }
};

export function DataProvider({ children }) {
  // Research areas ship with the site, so they can be shown before the database answers.
  const [remembered] = useState(recall);
  const [data, setData] = useState({ ...EMPTY, ...remembered, researchAreas: RESEARCH_AREAS, settings: DEFAULT_SETTINGS });
  const [status, setStatus] = useState(() => Object.fromEntries(Object.keys(remembered).map((type) => [type, 'ready']))); // type -> 'loading' | 'ready' | 'error'

  const trying = useRef({}); // type -> the latest background search for it

  const fetchData = useCallback(async (type, options) => {
    const admin = inAdmin();
    const show = (items) => {
      // On public pages lists appear in short steps that a tap or scroll can interrupt. Forms in the admin panel need them at once.
      const step = inAdmin() ? (update) => update() : startTransition;
      step(() => { setData((d) => ({ ...d, [type]: items })); setStatus((s) => ({ ...s, [type]: 'ready' })); });
      if (!options?.includeDrafts && !publicStore.isCopy(items)) remember(type, items);
    };
    // The database said no: go on asking, and show the answer when it comes. A newer request ends this one.
    const search = trying.current[type] = {};
    const goOn = () => {
      const wanted = () => trying.current[type] === search && inAdmin() === admin;
      keepTrying(async () => (admin || options?.includeDrafts ? (await store()).read(type, options) : publicStore.readLive(type)), wanted)
        .then((items) => { if (items !== undefined && wanted()) show(items); });
    };
    setStatus((s) => ({ ...s, [type]: s[type] === 'ready' ? 'ready' : 'loading' }));
    try {
      const early = type === 'news' && !options?.includeDrafts ? await takeEarlyNews() : null;
      const items = early || await (inAdmin() || options?.includeDrafts ? (await store()).read(type, options) : publicStore.read(type));
      if (trying.current[type] === search || !publicStore.isCopy(items)) show(items);
      if (publicStore.isCopy(items)) goOn();
      return items;
    } catch (error) {
      console.error(`Could not load ${type}:`, error);
      setStatus((s) => ({ ...s, [type]: s[type] === 'ready' ? 'ready' : 'error' }));
      goOn();
      throw error;
    }
  }, []);

  const actions = useMemo(() => ({
    // Each action loads the database module the first time it is needed.
    ...Object.fromEntries(['createItem', 'updateItem', 'deleteItem', 'createMany', 'exportAll'].map((name) => [name, async (...args) => (await store())[name](...args)])),
    // `later` receives the item when the database had to be asked again, for as long as `wanted` says so.
    fetchItem: async (type, id, { later, wanted } = {}) => {
      if (inAdmin()) return (await store()).fetchItem(type, id);
      const goOn = () => later && keepTrying(() => publicStore.fetchLive(type, id), wanted).then((item) => { if (item !== undefined && wanted()) later(item); });
      try {
        const item = await publicStore.fetchItem(type, id);
        if (publicStore.isCopy(item)) goOn();
        return item;
      } catch (error) { goOn(); throw error; }
    },
    fetchItems: publicStore.fetchItems,
    saveSettings: async (values) => { await (await store()).saveSettings(values); await fetchData('settings'); },
  }), [fetchData]);

  useEffect(() => { fetchData('settings').catch(() => {}); }, [fetchData]);

  const value = useMemo(() => ({ ...data, status, fetchData, ...actions }), [data, status, fetchData, actions]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) throw new Error('useData must be used within a DataProvider');
  return context;
};

/** Loads one collection when the page opens and reports how that went. */
export const useCollection = (type, options) => {
  const { fetchData, status, [type]: items } = useData();
  const includeDrafts = options?.includeDrafts;
  const reload = useCallback(() => fetchData(type, { includeDrafts }).catch(() => {}), [fetchData, type, includeDrafts]);
  useEffect(() => { reload(); }, [reload]);
  const state = status[type];
  return { items, reload, loading: !state || state === 'loading', failed: state === 'error' };
};
