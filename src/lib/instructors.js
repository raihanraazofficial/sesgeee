/**
 * "Dr A, PhD (Professor, EEE) and Dr B (Lecturer)" -> [{ name, role }, ...]
 * Designations stand in brackets, because they often contain "and" and commas themselves.
 */
export const readInstructors = (text) => {
  const value = (text || '').trim();
  const tidy = (name) => name.replace(/^[\s,;&]+/, '').replace(/^and\s+/i, '').replace(/[\s,;&]+$/, '').trim();
  const people = [];
  let rest = value.replace(/([^()]*)\(((?:[^()]|\([^()]*\))*)\)/g, (_, before, role) => {
    // someone without a designation may be listed before this person
    const names = before.split(/\s+(?:and|&)\s+|\s*[;\n]\s*/).map(tidy).filter(Boolean);
    names.forEach((name, i) => people.push({ name, role: i === names.length - 1 ? role.trim() : '' }));
    return '';
  });
  rest = tidy(rest);
  if (rest) rest.split(/\s+(?:and|&)\s+|\s*[;\n]\s*/).map(tidy).filter(Boolean).forEach((name) => people.push({ name, role: '' }));
  return people;
};
