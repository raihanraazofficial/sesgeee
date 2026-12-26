const list = (v) => (Array.isArray(v) ? v : v ? [v] : []);
const clean = (v) => String(v ?? '').replace(/[{}]/g, '').replace(/\\/g, '').replace(/([&%$#_])/g, '\\$1').trim();
const plain = (v) => String(v || '').normalize('NFD').replace(/[^A-Za-z0-9 ]/g, '');

export const doiOf = (pub) => (pub.link || '').match(/10\.\d{4,9}\/[^\s?#]+/)?.[0] || '';

export const toBibtex = (pub) => {
  const kind = { conference: 'inproceedings', book_chapter: 'incollection' }[pub.publication_type] || 'article';
  const surname = plain(list(pub.authors)[0]).trim().split(' ').pop() || 'sesg';
  const word = plain(pub.title).split(' ').find((w) => w.length > 3) || 'paper';
  const fields = {
    title: `{${clean(pub.title)}}`,
    author: list(pub.authors).map(clean).join(' and '),
    ...(kind === 'article' && { journal: clean(pub.journal_name) }),
    ...(kind === 'inproceedings' && { booktitle: clean(pub.conference_name), address: clean(pub.location) }),
    ...(kind === 'incollection' && { booktitle: clean(pub.book_title), editor: list(pub.editor).map(clean).join(' and '), publisher: clean(pub.publisher), edition: clean(pub.edition), address: clean(pub.location) }),
    volume: clean(pub.volume), number: clean(pub.issue), pages: clean(pub.pages).replace(/\s*[-–—]+\s*/g, '--'),
    month: clean(pub.month).replace('.', '').toLowerCase(), year: clean(pub.year), doi: doiOf(pub), url: pub.link || '',
  };
  const body = Object.entries(fields).filter(([, v]) => v && v !== '{}').map(([k, v]) => `  ${k} = {${v}}`).join(',\n');
  return `@${kind}{${(surname + (pub.year || '') + word).toLowerCase()},\n${body}\n}`;
};
