import assert from 'node:assert/strict';
import { isAuthor, markAuthors, memberKeys } from '../src/lib/authors.js';

const people = [
  { name: 'A. S. Nazmul Huda, PhD', category: 'advisors' }, { name: 'Shameem Ahmad, PhD', category: 'advisors' }, { name: 'Amirul Islam, PhD', category: 'advisors' },
  { name: 'All Mumtahina Arika', category: 'team_members' }, { name: 'Abidur Rahman Sagor', category: 'alumni' }, { name: 'Outside Person', category: 'collaborators' },
];
const keys = memberKeys(people);
const found = (a) => markAuthors(a, keys).filter((x) => x.member).map((x) => x.piece);
for (const name of ['A.S. Nazmul Huda', 'AS Nazmul Huda', 'ASN Huda', 'Shameem Ahmad', 'S Ahmad', 'A. Islam', 'AM Arika', 'Abidur Rahman Sagor']) assert.deepEqual(found([name]), [name], name);
for (const name of ['P. Sagor', 'Shahidul Islam Khan', 'Shaikh Tawhidul Islam', 'Mohammad Rabib Uddin', 'Outside Person', 'Tofael Ahmed']) assert.deepEqual(found([name]), [], name);
assert.deepEqual(found(['X Y', 'and Amirul Islam']), ['Amirul Islam']);
assert.deepEqual(found('A.S. Nazmul Huda and Shameem Ahmad'), ['A.S. Nazmul Huda', 'Shameem Ahmad']);
assert.equal(markAuthors(['B C', 'and A. Islam'], keys).map((x) => x.piece).join(''), 'B C, and A. Islam');
assert.ok(isAuthor({ authors: ['S Ahmad'] }, people[1]));
console.log('author matching ok');
