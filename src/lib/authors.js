// Finds lab members in author lists, however the paper spells them:
// "A. S. Nazmul Huda, PhD" matches "A.S. Nazmul Huda", "AS Nazmul Huda" and "ASN Huda".
const letters = (text) => (text || '').normalize('NFD').toLowerCase().replace(/[^a-z]/g, '');
const words = (name) => (name || '')
  .replace(/,.*$/, '') // degrees after the comma
  .replace(/\b(dr|prof|professor|engr)\b\.?/gi, ' ')
  .replace(/([A-Z])\.(?=[A-Z])/g, '$1. ')
  .split(/[\s.]+/).filter(Boolean);

const keysOf = (person) => {
  const parts = words(person.name);
  const keys = [parts.join('')];
  if (parts.length > 1) keys.push(parts.slice(0, -1).map((w) => w[0]).join('') + parts[parts.length - 1]);
  return [...keys, ...(person.paper_names || [])].map(letters).filter((k) => k.length > 3);
};

/** Everyone listed on the People page except outside collaborators. */
export const memberKeys = (people) => new Set(people.filter((p) => p.category !== 'collaborators').flatMap(keysOf));

/** "A and B" -> pieces, each marked when it is a member. Joining the pieces gives back the original text. */
export const markAuthors = (authors, keys) => {
  const text = Array.isArray(authors) ? authors.join(', ') : authors || '';
  return text.split(/(\s*,\s*(?:and\s+)?|\s+and\s+|\s*;\s*|^and\s+)/i).filter(Boolean).map((piece) => ({ piece, member: keys.has(letters(piece)) }));
};

export const isAuthor = (publication, person) => markAuthors(publication.authors, new Set(keysOf(person))).some((a) => a.member);
