import assert from 'node:assert/strict';
import { readInstructors } from '../src/lib/instructors.js';

const same = (text, ...people) => assert.deepEqual(readInstructors(text).map((p) => [p.name, p.role]), people, text);
same('');
same('Dr A, PhD', ['Dr A, PhD', '']);
same('Dr A, PhD and Dr B', ['Dr A, PhD', ''], ['Dr B', '']);
same('Dr A, PhD (Professor, Electrical and Electronic Engineering) and Dr B (Lecturer, EEE)', ['Dr A, PhD', 'Professor, Electrical and Electronic Engineering'], ['Dr B', 'Lecturer, EEE']);
same('Dr A (Professor); Dr B', ['Dr A', 'Professor'], ['Dr B', '']);
same('Dr A and Dr B (Lecturer (EEE))', ['Dr A', ''], ['Dr B', 'Lecturer (EEE)']);
same('Andrew Anderson & Sandy (Adjunct)', ['Andrew Anderson', ''], ['Sandy', 'Adjunct']);
console.log('instructor names ok');
