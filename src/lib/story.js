import { useCallback, useEffect, useState } from 'react';
import { useCollection, useData } from '@/contexts/DataContext';
import { findByLink } from './utils';

const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** "N/A", "None" and "-" were typed into old records. They say nothing, so they are not shown. */
export const known = (value) => (value && !/^(n\/?a|none|-)$/i.test(String(value).trim()) ? value : null);

/** Until a full story is written, the short description is the text of the page. */
export const storyOf = ({ description = '', content = '' }) => {
  const written = /<(img|iframe|video|table)|[^\s<>][^<>]*(?=<|$)/i.test((content || '').replace(/<(?!img|iframe|video|table)[^>]*>/gi, '').trim());
  if (written) return { excerpt: description, content };
  return { excerpt: '', content: (description || '').split(/\n+/).filter((t) => t.trim()).map((t) => `<p>${escape(t.trim())}</p>`).join('') };
};

/** Finds the item for a short link in the list, then fetches it whole: lists come without the story. */
export function useStory(type, slug) {
  const { fetchItem } = useData();
  const { items, loading, failed, reload } = useCollection(type);
  const id = findByLink(items, slug)?.id;
  const [{ item, state }, setResult] = useState({ item: null, state: 'loading' });
  const load = useCallback(() => {
    if (!id) return undefined;
    let current = true;
    setResult({ item: null, state: 'loading' });
    const show = (found) => current && setResult((shown) => (found && shown.item?.updated_at === found.updated_at && shown.item ? shown : { item: found, state: found ? 'ready' : 'missing' }));
    fetchItem(type, id, { later: show, wanted: () => current })
      .then(show)
      .catch(() => current && setResult({ item: null, state: 'failed' }));
    return () => { current = false; };
  }, [fetchItem, type, id]);
  useEffect(() => load(), [load]);
  return { item, items, retry: failed ? reload : load, failed: failed || state === 'failed', loading: loading || (Boolean(id) && state === 'loading'), missing: state === 'missing' || (!loading && !id) };
}
