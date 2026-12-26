import React, { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { Edit2, Plus, Search, Trash2, Upload } from 'lucide-react';
import { toast } from 'react-toastify';
import { useCollection, useData } from '@/contexts/DataContext';
import { Empty, Loaded, Loading, Tabs } from '@/components/common';
import { cn, shrinkImage, toLocalInput } from '@/lib/utils';
import Modal from '../Modal';

const RichEditor = lazy(() => import('./RichEditor'));
const get = (object, path) => path.split('.').reduce((o, k) => o?.[k], object);
const listOf = (value) => (Array.isArray(value) ? value : value ? [value] : []);

/** Stored value -> what the input shows. Lists stay plain text while typing, so commas work. */
const toInput = (field, value) => {
  switch (field.type) {
    case 'list': return listOf(value).join(', ');
    case 'lines': return listOf(value).join('\n');
    case 'multi': return listOf(value);
    case 'checkbox': return Boolean(value);
    case 'date': return value ? String(value).slice(0, 10) : '';
    case 'datetime': return toLocalInput(value);
    default: return value ?? '';
  }
};
/** What the input holds -> value to store. */
const toStored = (field, value) => {
  switch (field.type) {
    case 'list': return value.split(',').map((v) => v.trim()).filter(Boolean);
    case 'lines': return value.split('\n').map((v) => v.trim()).filter(Boolean);
    case 'number': return value === '' ? null : Number(value);
    case 'date': return value ? `${value}T00:00:00.000Z` : null;
    case 'datetime': return value ? new Date(value).toISOString() : new Date().toISOString();
    case 'multi': case 'checkbox': case 'richtext': return value;
    default: return typeof value === 'string' ? value.trim() : value;
  }
};

const flat = (fields) => fields.filter((f) => f.name);
const fill = (fields, item) => Object.fromEntries(flat(fields).map((f) => {
  const stored = item ? get(item, f.name) : undefined;
  const start = typeof f.initial === 'function' ? f.initial() : f.initial;
  return [f.name, toInput(f, item ? stored : start)];
}));
const collect = (fields, form, item) => {
  const out = {};
  flat(fields).forEach((f) => {
    const value = toStored(f, form[f.name]);
    const [parent, child] = f.name.split('.');
    if (child) out[parent] = { ...(item?.[parent] || {}), ...out[parent], [child]: value };
    else out[parent] = value;
  });
  return out;
};

function ImageInput({ value, common, onPick }) {
  const [busy, setBusy] = useState(false);
  const uploaded = value.startsWith('data:');
  const pick = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try { onPick(await shrinkImage(file)); } catch (error) { toast.error(error.message); } finally { setBusy(false); }
  };
  return (
    <div className="flex items-start gap-3">
      <span className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-lg bg-primary-50 text-xs text-gray-600">{value ? <img src={value} alt="" className="h-full w-full object-cover" /> : 'No photo'}</span>
      <div className="min-w-0 flex-1 space-y-2">
        {uploaded ? <p className="flex min-h-[42px] items-center text-sm">Uploaded photo</p> : <input type="text" inputMode="url" {...common} aria-label="Image link" placeholder="Paste an image link, or upload" />}
        <div className="flex gap-2">
          <label className="btn-secondary !min-h-[40px] cursor-pointer focus-within:ring-2 focus-within:ring-sun-400"><Upload className="h-4 w-4" />{busy ? 'Preparing...' : 'Upload photo'}<input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={pick} /></label>
          {value && <button type="button" className="btn-secondary !min-h-[40px]" onClick={() => onPick('')}>Remove</button>}
        </div>
      </div>
    </div>
  );
}

function Field({ field, form, set, locked }) {
  const value = form[field.name];
  const id = `f-${field.name}`;
  const common = { id, required: field.required, value, className: 'field', placeholder: field.placeholder, readOnly: locked, onChange: (e) => set(field.name, e.target.value) };
  if (field.type === 'checkbox') {
    return <label className="flex min-h-[44px] items-center gap-3 self-end font-medium text-gray-800"><input type="checkbox" className="h-5 w-5 accent-primary-600" checked={value} onChange={(e) => set(field.name, e.target.checked)} />{field.label}</label>;
  }
  let control;
  if (['textarea', 'lines'].includes(field.type)) control = <textarea rows={field.rows || 4} {...common} />;
  else if (field.type === 'select') {
    const options = field.options.some(([v]) => v === value) ? field.options : [[value, value || 'Choose'], ...field.options];
    control = <select {...common}>{options.map(([v, name]) => <option key={v} value={v}>{name}</option>)}</select>;
  } else if (field.type === 'richtext') control = <Suspense fallback={<Loading text="Opening the editor..." />}><RichEditor value={value} onChange={(html) => set(field.name, html)} /></Suspense>;
  else if (field.type === 'image') control = <ImageInput value={value} common={common} onPick={(v) => set(field.name, v)} />;
  else if (field.type === 'multi') {
    control = <div className="flex flex-wrap gap-2">{[...new Set([...field.options, ...value])].map((o) => {
      const on = value.includes(o);
      return <button key={o} type="button" aria-pressed={on} onClick={() => set(field.name, on ? value.filter((v) => v !== o) : [...value, o])} className={cn('min-h-[40px] rounded-lg border px-3 text-sm font-medium', on ? 'border-primary-600 bg-primary-600 text-white' : 'border-gray-300 text-gray-800 hover:border-primary-400')}>{o}</button>;
    })}</div>;
  } else control = <input type={{ list: 'text', datetime: 'datetime-local' }[field.type] || field.type || 'text'} step={field.type === 'number' ? 'any' : undefined} {...common} />;
  const Wrap = ['richtext', 'multi', 'image'].includes(field.type) ? 'div' : 'label';
  return (
    <Wrap className={cn('block min-w-0', (field.wide || ['richtext', 'multi', 'textarea', 'lines', 'image'].includes(field.type)) && 'sm:col-span-2')}>
      <span className="label">{field.label}{field.required && ' *'}</span>{control}
      {field.hint && <span className="mt-1.5 block text-sm text-gray-600">{field.hint}</span>}
    </Wrap>
  );
}

function Editor({ type, noun, fields, item, defaults, makeItem, items, onClose, onSaved }) {
  const { createItem, updateItem } = useData();
  const initial = useMemo(() => ({ ...fill(fields, item), ...(!item && defaults) }), []); // eslint-disable-line
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const dirty = useRef(false);
  const set = (name, value) => { dirty.current = true; setForm((f) => ({ ...f, [name]: value })); };
  const close = () => { if (!saving && (!dirty.current || window.confirm('Close without saving your changes?'))) onClose(); };

  const submit = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const missing = flat(fields).find((f) => f.required && ((f.type === 'image' && !form[f.name]) || (f.type === 'richtext' && !form[f.name].replace(/<(?!img|iframe|video|table)[^>]*>/g, '').trim())));
    if (missing) { toast.error(`${missing.label} is empty`); return; }
    const values = collect(fields, form, item);
    setSaving(true);
    try {
      if (item) await updateItem(type, item.id, values);
      else if (makeItem) {
        const made = makeItem(values, items);
        await createItem(type, made.values, made.id);
      } else await createItem(type, values);
      toast.success(`${noun} saved`);
      onSaved();
    } catch (error) {
      toast.error(error.message || 'Could not save'); // the form stays open with everything still in it
      setSaving(false);
    }
  };
  // Articles get the whole screen: writing on the left, settings on the right.
  const wide = fields.some((f) => f.type === 'richtext');
  const shown = fields.filter((f) => !f.show || f.show(form));
  const draw = (f) => (f.heading
    ? <h3 key={f.heading} className="mt-2 border-t border-gray-200 pt-5 text-base font-semibold sm:col-span-2">{f.heading}</h3>
    : <Field key={f.name} field={f} locked={Boolean(item && f.fixed)} form={form} set={set} />);
  const isWriting = (f) => ['title', 'excerpt', 'content'].includes(f.name);
  return (
    <Modal title={`${item ? 'Edit' : 'Add'} ${noun.toLowerCase()}`} onClose={close} wide={wide}>
      <form onSubmit={submit} className={wide ? 'flex min-h-full flex-col' : ''}>
        {wide ? (
          <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-5 p-5 lg:p-7">{shown.filter(isWriting).map(draw)}</div>
            <div className="space-y-5 border-t border-gray-200 bg-gray-50 p-5 lg:border-l lg:border-t-0">{shown.filter((f) => !isWriting(f)).map(draw)}</div>
          </div>
        ) : <div className="grid gap-5 p-5 sm:grid-cols-2 lg:p-7">{shown.map(draw)}</div>}
        <div className="sticky bottom-0 z-10 flex justify-end gap-3 border-t border-gray-200 bg-white p-4">
          <button type="button" className="btn-secondary" onClick={close}>Cancel</button>
          <button className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  );
}

/**
 * List, search, add, edit and delete for one collection.
 * makeItem: (values, items) => ({ id, values }) for collections that choose their own document ids.
 * loadFull: the list holds partial items, so fetch the whole document before editing.
 */
export default function CrudPage({ type, title, noun, fields, tabs, tabField = 'category', allTab = true, searchIn, sort, render, loadFull, makeItem, actions, rowActions }) {
  const { fetchItem, deleteItem } = useData();
  const state = useCollection(type, { includeDrafts: true });
  const [tab, setTab] = useState(allTab ? 'all' : tabs[0].id);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null); // { item } or { item: null }
  const [busy, setBusy] = useState(null);

  const q = search.trim().toLowerCase();
  const items = state.items
    .filter((i) => !tabs || tab === 'all' || i[tabField] === tab)
    .filter((i) => !q || searchIn.some((k) => listOf(i[k]).join(' ').toLowerCase().includes(q)))
    .sort(sort);
  const tabItems = tabs && [...(allTab ? [{ id: 'all', name: 'All' }] : []), ...tabs].map((t) => ({ ...t, count: t.id === 'all' ? state.items.length : state.items.filter((i) => i[tabField] === t.id).length }));

  const edit = async (item) => {
    if (!loadFull) { setEditing({ item }); return; }
    setBusy(item.id);
    try {
      const full = await fetchItem(type, item.id);
      if (!full) throw new Error('This item no longer exists.');
      setEditing({ item: full });
    } catch (error) { toast.error(`Could not open it: ${error.message}`); } finally { setBusy(null); }
  };
  const remove = async (item) => {
    const name = item.name || item.title || item.recipient_name || 'this item';
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    setBusy(item.id);
    try {
      await deleteItem(type, item.id);
      toast.success(`${noun} deleted`);
      await state.reload();
    } catch (error) { toast.error(error.message || 'Could not delete'); } finally { setBusy(null); }
  };

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">{title}</h1>
        <div className="flex flex-wrap gap-2">{actions?.(state)}<button className="btn-primary" onClick={() => setEditing({ item: null })}><Plus className="h-4 w-4" />Add {noun.toLowerCase()}</button></div>
      </div>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        {tabItems && <Tabs label="Filter" items={tabItems} value={tab} onChange={setTab} />}
        <label className="relative min-w-[220px] flex-1"><span className="sr-only">Search</span><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" /><input type="search" className="field !pl-9" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
      </div>
      <Loaded state={state} isEmpty={!items.length} empty={<div className="card"><Empty title={q ? 'Nothing matches your search' : `No ${title.toLowerCase()} here yet`}><p>{q ? 'Try a different word.' : `Use "Add ${noun.toLowerCase()}" to create the first one.`}</p></Empty></div>}>
        <ul className="card divide-y divide-gray-200">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4 sm:flex-nowrap">
              <div className="flex min-w-0 flex-1 basis-full items-center gap-4 sm:basis-auto">{render(item)}</div>
              <div className="ml-auto flex shrink-0 gap-1">
                {rowActions?.(item)}
                <button className="icon-btn" aria-label={`Edit ${item.name || item.title || item.recipient_name}`} disabled={busy === item.id} onClick={() => edit(item)}><Edit2 className="h-4 w-4" /></button>
                <button className="icon-btn hover:!bg-red-50 hover:!text-red-700" aria-label={`Delete ${item.name || item.title || item.recipient_name}`} disabled={busy === item.id} onClick={() => remove(item)}><Trash2 className="h-4 w-4" /></button>
              </div>
            </li>
          ))}
        </ul>
      </Loaded>
      {editing && <Editor {...{ type, noun, fields, makeItem }} items={state.items} item={editing.item} defaults={tabs && tab !== 'all' ? { [tabField]: tab } : undefined} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); state.reload(); }} />}
    </>
  );
}

export const Row = ({ image, title, children, badges }) => (
  <>
    {image !== undefined && (image ? <img src={image} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-lg bg-primary-50 object-cover" /> : <span className="h-14 w-14 shrink-0 rounded-lg bg-primary-50" />)}
    <div className="min-w-0"><p className="font-semibold leading-snug text-primary-950">{title}</p><p className="mt-0.5 line-clamp-2 text-sm text-gray-600">{children}</p>{badges && <p className="mt-1.5 flex flex-wrap gap-1.5">{badges}</p>}</div>
  </>
);
