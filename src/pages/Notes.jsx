import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Pin, Search } from 'lucide-react';
import { useCollection } from '@/contexts/DataContext';
import { CardContainer, CardItem } from '@/components/ui/3d-card';
import { Empty, Img, Loaded, PageHeader } from '@/components/common';
import { SelectField } from '@/components/ui/select';
import { formatDate, noteUrl } from '@/lib/utils';

export const sortNotes = (a, b) => Number(b.is_pinned || 0) - Number(a.is_pinned || 0) || new Date(b.published_date || 0) - new Date(a.published_date || 0);

export const NoteCard = ({ note }) => (
  <CardContainer containerClassName="h-full">
    <Link to={noteUrl(note)} className="card group flex h-full flex-col overflow-hidden transition-shadow hover:shadow-lift">
      {note.featured_image && <Img src={note.featured_image} alt="" className="h-44 w-full object-cover" />}
      <CardItem translateZ={26} className="flex flex-1 flex-col p-5">
        <p className="mb-2 flex flex-wrap gap-1.5"><span className="chip bg-primary-100 text-primary-800">{note.subject}</span>{note.is_pinned && <span className="chip bg-sun-400 text-primary-950"><Pin className="h-3 w-3" />Pinned</span>}</p>
        <h2 className="text-lg font-bold leading-snug group-hover:text-primary-600">{note.title}</h2>
        {note.excerpt && <p className="mt-2 line-clamp-3 text-gray-600">{note.excerpt}</p>}
        {note.tags?.length > 0 && <p className="mt-3 text-sm text-gray-600">{note.tags.slice(0, 3).join(', ')}</p>}
        <p className="mt-auto pt-4 text-sm text-gray-600">{note.author}, {formatDate(note.published_date)}</p>
      </CardItem>
    </Link>
  </CardContainer>
);

export default function Notes() {
  const state = useCollection('notes');
  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState('all');
  const published = useMemo(() => state.items.filter((n) => n.status === 'published'), [state.items]);
  const subjects = [...new Set(published.map((n) => n.subject).filter(Boolean))].sort();
  const q = search.trim().toLowerCase();
  const notes = published
    .filter((n) => (subject === 'all' || n.subject === subject) && (!q || [n.title, n.excerpt, n.author, n.subject, ...(n.tags || [])].some((v) => v?.toLowerCase().includes(q))))
    .sort(sortNotes);
  return (
    <>
      <PageHeader title="Student Notes" model="notes"><p>Course materials &amp; study resources for Power System &amp; Smart Grid subjects</p></PageHeader>
      <section className="shell py-12">
        <div className="mb-8 grid gap-4 sm:grid-cols-[2fr_1fr]">
          <label><span className="label">Search</span><span className="relative block"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" /><input type="search" className="field !pl-9" placeholder="Search notes" value={search} onChange={(e) => setSearch(e.target.value)} /></span></label>
          <div><label className="label" htmlFor="subject">Subject</label><SelectField id="subject" value={subject} onChange={setSubject} options={[['all', 'All subjects'], ...subjects.map((s) => [s, s])]} /></div>
        </div>
        <Loaded state={state} loadingText="Loading notes..." isEmpty={!notes.length} empty={<Empty icon={BookOpen} title="No notes found"><p>{q || subject !== 'all' ? 'Try adjusting your search or filters.' : 'Notes will appear once published.'}</p></Empty>}>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">{notes.map((n) => <NoteCard key={n.id} note={n} />)}</div>
        </Loaded>
      </section>
    </>
  );
}
