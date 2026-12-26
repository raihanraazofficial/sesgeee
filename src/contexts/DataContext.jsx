import React, { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_SETTINGS, HOME_SLIDES, RESEARCH_AREAS } from '../data/defaults';
import { takeEarlyNews } from '../data/newsQuery';
import * as publicStore from '../data/publicStore';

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

  const fetchData = useCallback(async (type, options) => {
    setStatus((s) => ({ ...s, [type]: s[type] === 'ready' ? 'ready' : 'loading' }));
    try {
      const early = type === 'news' && !options?.includeDrafts ? await takeEarlyNews() : null;
      const items = early || await (inAdmin() || options?.includeDrafts ? (await store()).read(type, options) : publicStore.read(type));
      // On public pages lists appear in short steps that a tap or scroll can interrupt. Forms in the admin panel need them at once.
      const show = inAdmin() ? (update) => update() : startTransition;
      show(() => { setData((d) => ({ ...d, [type]: items })); setStatus((s) => ({ ...s, [type]: 'ready' })); });
      if (!options?.includeDrafts) remember(type, items);
      return items;
    } catch (error) {
      console.error(`Could not load ${type}:`, error);
      setStatus((s) => ({ ...s, [type]: s[type] === 'ready' ? 'ready' : 'error' }));
      throw error;
    }
  }, []);

  const actions = useMemo(() => ({
    // Each action loads the database module the first time it is needed.
    ...Object.fromEntries(['createItem', 'updateItem', 'deleteItem', 'createMany', 'exportAll'].map((name) => [name, async (...args) => (await store())[name](...args)])),
    fetchItem: async (type, id) => (inAdmin() ? await store() : publicStore).fetchItem(type, id),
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
