import React, { useMemo, useRef, useState } from 'react';
import { ExternalLink, Quote } from 'lucide-react';
import { toast } from 'react-toastify';
import { useCollection, useData } from '@/contexts/DataContext';
import { markAuthors, memberKeys } from '@/lib/authors';
import { cn } from '@/lib/utils';
import { toBibtex } from '@/lib/bibtex';
import Modal from './Modal';

const TYPES = {
  journal: { name: 'Journal Article', prefix: 'J', style: 'bg-primary-600 text-white' },
  conference: { name: 'Conference Proceedings', prefix: 'C', style: 'bg-primary-950 text-white' },
  book_chapter: { name: 'Book Chapter', prefix: 'B', style: 'bg-sun-400 text-primary-950' },
};

/** Author list with SESG members picked out automatically from the People page. */
function Authors({ value }) {
  const { people } = useData();
  const keys = useMemo(() => memberKeys(people), [people]);
  return <span className="font-semibold text-gray-900">{markAuthors(value, keys).map(({ piece, member }, i) => (member
    ? <span key={i} title="SESG member" className="font-bold text-[#2f55e8]">{piece}</span>
    : <React.Fragment key={i}>{piece}</React.Fragment>))}</span>;
}
export const newestPublication = (a, b) => (Number(b.year) || 0) - (Number(a.year) || 0) || new Date(b.created_at || 0) - new Date(a.created_at || 0);

export const Citation = ({ pub }) => {
  const start = <><Authors value={pub.authors} />, "{pub.title},"</>;
  const pages = pub.pages && `, pp. ${pub.pages}`;
  if (pub.publication_type === 'conference') {
    return <>{start} in <em>{pub.conference_name || 'Conference Proceedings'}</em>{pub.location && `, ${pub.location}`}, {pub.year}{pages}.</>;
  }
  if (pub.publication_type === 'book_chapter') {
    const editors = Array.isArray(pub.editor) ? pub.editor : [pub.editor].filter(Boolean);
    return <>{start} in <em>{pub.book_title || 'Book Title'}</em>{pub.edition && `, ${pub.edition}`}{editors.length > 0 && `, ${editors.join(', ')}, ${editors.length === 1 ? 'Ed.' : 'Eds.'}`}{pub.publisher && `. ${pub.publisher}`}{pub.location && `, ${pub.location}`}, {pub.year}{pages}.</>;
  }
  return <>{start} <em>{pub.journal_name || 'Journal'}</em>{pub.volume && `, vol. ${pub.volume}`}{pub.issue && `, no. ${pub.issue}`}{pages}, {[pub.month, pub.year].filter(Boolean).join(' ')}.</>;
};

function CiteDialog({ pub, onClose }) {
  const ieee = useRef(null);
  const bibtex = toBibtex(pub);
  const copy = (value, what) => navigator.clipboard.writeText(value).then(() => toast.success(`${what} copied`), () => toast.error('Copying was blocked by the browser'));
  return (
    <Modal title="Cite this publication" onClose={onClose}>
      <div className="space-y-6 p-5 sm:p-7">
        <section><div className="mb-2 flex items-center justify-between"><h3 className="text-base font-semibold">IEEE</h3><button className="text-link min-h-[40px]" onClick={() => copy(ieee.current.innerText, 'Citation')}>Copy</button></div>
          <p ref={ieee} className="rounded-xl bg-primary-50 p-4 leading-relaxed"><Citation pub={pub} /></p></section>
        <section><div className="mb-2 flex items-center justify-between"><h3 className="text-base font-semibold">BibTeX</h3><button className="text-link min-h-[40px]" onClick={() => copy(bibtex, 'BibTeX')}>Copy</button></div>
          <pre className="overflow-x-auto rounded-xl bg-primary-950 p-4 text-sm leading-6 text-primary-100">{bibtex}</pre></section>
      </div>
    </Modal>
  );
}

export default function PublicationList({ items, numbers }) {
  const [citing, setCiting] = useState(null);
  useCollection('people'); // names to highlight
  return (
    <>
      <ol className="divide-y divide-gray-200 border-y border-gray-200">
        {items.map((pub) => {
          const type = TYPES[pub.publication_type] || TYPES.journal;
          return (
            <li key={pub.id} className="flex gap-4 py-6 sm:gap-6">
              <span title={type.name} className={cn('grid h-12 w-14 shrink-0 place-items-center rounded-lg font-heading text-sm font-bold', type.style)}>{numbers ? `${type.prefix}.${numbers[pub.id]}` : type.prefix}</span>
              <div className="min-w-0">
                <p className="leading-relaxed"><Citation pub={pub} /></p>
                <p className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-gray-600">
                  <span>{type.name}</span>
                  {pub.citations > 0 && <span>Citations: {pub.citations}</span>}
                  {pub.is_open_access && <span className="font-semibold text-primary-700">Open Access</span>}
                  {pub.link && <a href={pub.link} target="_blank" rel="noopener noreferrer" className="text-link py-1.5">Publication Link<ExternalLink className="h-4 w-4" /></a>}
                  <button className="text-link py-1.5" aria-label={`Cite ${pub.title}`} onClick={() => setCiting(pub)}><Quote className="h-4 w-4" />Cite</button>
                </p>
              </div>
            </li>
          );
        })}
      </ol>
      {citing && <CiteDialog pub={citing} onClose={() => setCiting(null)} />}
    </>
  );
}
