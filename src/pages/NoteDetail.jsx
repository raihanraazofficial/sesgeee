import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calendar, Send, User } from 'lucide-react';
import { toast } from 'react-toastify';
import { useCollection, useData } from '@/contexts/DataContext';
import ArticleLayout from '@/components/ArticleLayout';
import { Empty, LoadFailed, Loading } from '@/components/common';
import { findByLink, formatDate, noteUrl } from '@/lib/utils';
import { articleData } from '@/data/seo';
import usePageTitle from '@/lib/usePageTitle';
import { sortNotes } from './Notes';

function Comments({ noteId }) {
  const { createItem } = useData();
  const { items, reload } = useCollection('comments');
  const [form, setForm] = useState({ name: '', text: '' });
  const [sending, setSending] = useState(false);
  const comments = items.filter((c) => c.note_id === noteId).sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));

  const submit = async (e) => {
    e.preventDefault();
    const name = form.name.trim(), text = form.text.trim();
    if (!name || !text) return;
    setSending(true);
    try {
      await createItem('comments', { note_id: noteId, name, text });
      setForm({ name: '', text: '' });
      await reload();
    } catch {
      toast.error('Your comment was not posted. Please try again.');
    } finally { setSending(false); }
  };
  return (
    <section className="no-print mt-12 border-t border-gray-200 pt-10">
      <h2 className="mb-5 text-xl font-bold">Comments ({comments.length})</h2>
      <form onSubmit={submit} className="mb-6 space-y-3">
        <label className="block"><span className="label">Your name</span><input required maxLength={80} className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label className="block"><span className="label">Comment</span><textarea required maxLength={2000} rows={3} className="field" value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} /></label>
        <button className="btn-primary" disabled={sending}><Send className="h-4 w-4" />{sending ? 'Posting...' : 'Post Comment'}</button>
      </form>
      {comments.length === 0 && <p className="text-gray-600">No comments yet. Be the first!</p>}
      <ul className="divide-y divide-gray-200">{comments.map((c) => <li key={c.id} className="py-4"><p className="text-sm"><strong className="text-primary-950">{c.name}</strong> <span className="ml-2 text-gray-600">{formatDate(c.created_at)}</span></p><p className="mt-1 whitespace-pre-wrap break-words">{c.text}</p></li>)}</ul>
    </section>
  );
}

export default function NoteDetail() {
  const { noteId } = useParams();
  const { items, loading, failed, reload } = useCollection('notes');
  const published = items.filter((n) => n.status === 'published');
  const note = findByLink(published, noteId);
  usePageTitle(note?.title || 'Student Notes', note ? { description: note.excerpt, image: note.featured_image, type: 'article', data: articleData(note, window.location.origin + noteUrl(note), window.location.origin) } : { hidden: !loading });

  if (loading) return <div className="min-h-screen pt-28"><Loading text="Loading note..." /></div>;
  if (failed) return <div className="pt-28"><LoadFailed onRetry={reload} /></div>;
  if (!note) return <div className="pt-28"><Empty title="Note Not Found"><p>The note you're looking for doesn't exist.</p><Link to="/notes" className="btn-primary">Back to Notes</Link></Empty></div>;

  const related = published.filter((n) => n.id !== note.id)
    .sort((a, b) => Number(b.subject === note.subject) - Number(a.subject === note.subject) || sortNotes(a, b))
    .slice(0, 3).map((n) => ({ id: n.id, to: noteUrl(n), image: n.featured_image, title: n.title, detail: n.subject }));
  return (
    <ArticleLayout
      strip={false} item={note} image={note.featured_image} back={{ to: '/notes', label: 'Back to Notes' }} related={related} relatedTitle="Related Notes"
      badges={<><span className="chip bg-white text-primary-950">{note.subject}</span>{note.is_pinned && <span className="chip bg-sun-400 text-primary-950">Pinned</span>}</>}
      meta={<><span className="flex items-center gap-2"><User className="h-4 w-4" />{note.author}</span><span className="flex items-center gap-2"><Calendar className="h-4 w-4" />{formatDate(note.published_date, { year: 'numeric', month: 'long', day: 'numeric' })}</span></>}
    ><Comments key={note.id} noteId={note.id} /></ArticleLayout>
  );
}
