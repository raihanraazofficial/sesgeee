import React, { useMemo, useRef, useState } from 'react';
import { ExternalLink, Quote } from 'lucide-react';
import { toast } from 'react-toastify';
import { useCollection, useData } from '@/contexts/DataContext';
import { markAuthors, memberKeys } from '@/lib/authors';
import { cn } from '@/lib/utils';
import { toBibtex } from '@/lib/bibtex';
import Modal from './Modal';
import { Reveal } from './common';

const HEX = { clipPath: 'polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)' };

const TYPES = {
  journal: { name: 'Journal Article', prefix: 'J', style: 'bg-primary-600 text-white' },
  conference: { name: 'Conference Proceedings', prefix: 'C', style: 'bg-primary-950 text-white' },
  book_chapter: { name: 'Book Chapter', prefix: 'B', style: 'bg-sun-400 text-primary-950' },
};

// The names to pick out are worked out once per list of people, not again for every paper.
const keysFor = new WeakMap();
const membersOf = (people) => { if (!keysFor.has(people)) keysFor.set(people, memberKeys(people)); return keysFor.get(people); };

/** Author list with SESG members picked out automatically from the People page. */
function Authors({ value }) {
  const { people } = useData();
  const keys = membersOf(people);
  return <span className="font-semibold text-gray-900">{markAuthors(value, keys).map(({ piece, member }, i) => (member
    ? <span key={i} title="SESG member" className="font-bold text-[#2f55e8]">{piece}</span>
    : <React.Fragment key={i}>{piece}</React.Fragment>))}</span>;
}
export const newestPublication = (a, b) => (Number(b.year) || 0) - (Number(a.year) || 0) || new Date(b.created_at || 0) - new Date(a.created_at || 0);

const Venue = ({ pub }) => {
  const pages = pub.pages && `, pp. ${pub.pages}`;
  if (pub.publication_type === 'conference') {
    return <><em>{pub.conference_name || 'Conference Proceedings'}</em>{pub.location && `, ${pub.location}`}, {pub.year}{pages}.</>;
  }
  if (pub.publication_type === 'book_chapter') {
    const editors = Array.isArray(pub.editor) ? pub.editor : [pub.editor].filter(Boolean);
    return <><em>{pub.book_title || 'Book Title'}</em>{pub.edition && `, ${pub.edition}`}{editors.length > 0 && `, ${editors.join(', ')}, ${editors.length === 1 ? 'Ed.' : 'Eds.'}`}{pub.publisher && `. ${pub.publisher}`}{pub.location && `, ${pub.location}`}, {pub.year}{pages}.</>;
  }
  return <><em>{pub.journal_name || 'Journal'}</em>{pub.volume && `, vol. ${pub.volume}`}{pub.issue && `, no. ${pub.issue}`}{pages}, {[pub.month, pub.year].filter(Boolean).join(' ')}.</>;
};

export const Citation = ({ pub }) => <><Authors value={pub.authors} />, "{pub.title}," {['conference', 'book_chapter'].includes(pub.publication_type) && 'in '}<Venue pub={pub} /></>;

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

/** J.1 is the newest journal article, J.2 the one before it. The same order as the Publications page when nothing is filtered. */
const numbered = (all) => {
  const counts = {};
  return Object.fromEntries([...all].sort(newestPublication).map((p) => { counts[p.publication_type] = (counts[p.publication_type] || 0) + 1; return [p.id, counts[p.publication_type]]; }));
};

export default function PublicationList({ items, numbers: given }) {
  const [citing, setCiting] = useState(null);
  const { publications } = useData();
  const numbers = useMemo(() => given || numbered(publications), [given, publications]);
  useCollection('people'); // names to highlight
  return (
    <>
      <ol className="space-y-5">
        {items.map((pub, i) => {
          const type = TYPES[pub.publication_type] || TYPES.journal;
          return (
            <li key={pub.id}><Reveal delay={Math.min(i, 3) * 0.06}>
              <article className="group rounded-3xl border border-gray-100 bg-white p-5 shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift sm:flex sm:gap-6 sm:p-7">
                <div className="mb-4 flex items-center gap-3 sm:mb-0 sm:w-[5.2rem] sm:shrink-0 sm:flex-col sm:gap-2">
                  <span title={type.name} className={cn('grid h-14 w-16 shrink-0 place-items-center font-heading text-sm font-bold transition-transform duration-300 group-hover:scale-105 sm:h-[4.4rem] sm:w-[5.1rem] sm:text-base', type.style)} style={HEX}>{numbers[pub.id] ? `${type.prefix}.${numbers[pub.id]}` : type.prefix}</span>
                  <span className="font-heading text-lg font-bold tabular-nums text-primary-950">{pub.year}</span>
                  <span className="ml-auto text-right text-sm font-medium text-gray-600 sm:hidden">{type.name}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="mb-1.5 hidden flex-wrap items-center gap-2.5 text-sm font-medium text-gray-600 sm:flex">{type.name}{pub.is_open_access && <span className="chip bg-sun-100 text-primary-950">Open Access</span>}</p>
                  <h3 className="text-lg font-bold leading-snug sm:text-xl">{pub.link ? <a href={pub.link} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-primary-600">{pub.title}</a> : pub.title}</h3>
                  <p className="mt-2.5 leading-relaxed"><Authors value={pub.authors} /></p>
                  <p className="mt-1.5 leading-relaxed text-gray-600"><Venue pub={pub} /></p>
                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    {pub.link && <a href={pub.link} target="_blank" rel="noopener noreferrer" className="btn-primary flex-1 sm:flex-none">Publication Link<ExternalLink className="h-4 w-4" /></a>}
                    <button type="button" className="btn-secondary" aria-label={`Cite ${pub.title}`} onClick={() => setCiting(pub)}><Quote className="h-4 w-4" />Cite</button>
                    {pub.is_open_access && <span className="chip bg-sun-100 text-primary-950 sm:hidden">Open Access</span>}
                    {pub.citations > 0 && <span className="text-sm font-medium text-gray-600 sm:ml-1">Citations: {pub.citations}</span>}
                  </div>
                </div>
              </article>
            </Reveal></li>
          );
        })}
      </ol>
      {citing && <CiteDialog pub={citing} onClose={() => setCiting(null)} />}
    </>
  );
}
