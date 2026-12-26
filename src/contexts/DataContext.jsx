import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_SETTINGS, HOME_SLIDES, RESEARCH_AREAS } from '../data/defaults';

const DataContext = createContext(null);

// Firebase is large, so it is fetched separately and never holds up the first view of a page.
const store = () => import('../data/store');

const EMPTY = { people: [], publications: [], projects: [], achievements: [], news: [], notes: [], certificates: [], comments: [], positions: [], photoGallery: [], homeSlides: HOME_SLIDES };

export function DataProvider({ children }) {
  // Research areas ship with the site, so they can be shown before the database answers.
  const [data, setData] = useState({ ...EMPTY, researchAreas: RESEARCH_AREAS, settings: DEFAULT_SETTINGS });
  const [status, setStatus] = useState({}); // type -> 'loading' | 'ready' | 'error'

  const fetchData = useCallback(async (type, options) => {
    setStatus((s) => ({ ...s, [type]: s[type] === 'ready' ? 'ready' : 'loading' }));
    try {
      const items = await (await store()).read(type, options);
      setData((d) => ({ ...d, [type]: items }));
      setStatus((s) => ({ ...s, [type]: 'ready' }));
      return items;
    } catch (error) {
      console.error(`Could not load ${type}:`, error);
      setStatus((s) => ({ ...s, [type]: s[type] === 'ready' ? 'ready' : 'error' }));
      throw error;
    }
  }, []);

  const actions = useMemo(() => ({
    // Each action loads the database module the first time it is needed.
    ...Object.fromEntries(['fetchItem', 'createItem', 'updateItem', 'deleteItem', 'createMany', 'exportAll'].map((name) => [name, async (...args) => (await store())[name](...args)])),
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
