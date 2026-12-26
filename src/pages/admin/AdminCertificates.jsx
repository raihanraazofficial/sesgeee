import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, ChevronRight, Download, FileSpreadsheet, FolderPlus, QrCode, Trash2, Upload } from 'lucide-react';
import { toast } from 'react-toastify';
import { useData } from '@/contexts/DataContext';
import CrudPage, { Row } from '@/components/admin/CrudPage';
import { readInstructors } from '@/lib/instructors';
import Modal from '@/components/Modal';
import { courseKey, download, formatDay, newCertificateId, parseCsv, studentId } from '@/lib/utils';

const today = () => new Date().toISOString().slice(0, 10);
const FIELDS = [
  { name: 'student_id', label: 'BRACU ID', required: true, fixed: true, placeholder: '20301001', hint: 'People type this to verify. It cannot be changed after saving.' },
  { name: 'recipient_name', label: 'Name on the certificate', required: true }, { name: 'course_title', label: 'Course', required: true, wide: true },
  { name: 'cohort', label: 'Cohort', placeholder: 'Spring 2026' },
  { name: 'issue_date', label: 'Issued on', type: 'date', required: true, initial: today }, { name: 'instructor', label: 'Instructors', type: 'textarea', rows: 2, placeholder: 'Name (Designation) and Name (Designation)', hint: 'Designations go in brackets, with "and" between two people.' },
  { name: 'status', label: 'Status', type: 'select', initial: 'valid', options: [['valid', 'Valid'], ['revoked', 'Revoked']], hint: 'Everything on this form is shown to anyone who enters this BRACU ID.' },
];
const COLUMNS = ['student_id', 'recipient_name', 'course_title', 'cohort', 'issue_date', 'instructor'];
const HEADINGS = ['BRACU ID', 'Full name', 'Course name', 'Cohort', 'Issue date', 'Instructors'];
const plain = (heading) => String(heading ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
// The template's headings and the ones used by Export CSV both work.
const COLUMN_OF = Object.fromEntries(COLUMNS.flatMap((name, i) => [[name, name], [plain(HEADINGS[i]), name]]));
const headingOf = (column) => HEADINGS[COLUMNS.indexOf(column)];

// The issuers are saved with each certificate, so changing them in Settings never rewrites older ones.
const makeItem = (values, items, issuers) => ({ id: newCertificateId(values, items), values: { ...values, student_id: studentId(values.student_id), issued_by: issuers } });

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** Reads 2026-03-01, 1 Mar 2026 and 1-Mar-26. Refuses 01/03/2026, which could be January or March. */
const isoDay = (value) => {
  let [, y, m, d] = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value) || [];
  if (!y) {
    const named = /^(\d{1,2})[\s-]+([a-z]{3,9})\.?,?[\s-]+(\d{4}|\d{2})$/i.exec(value);
    if (!named) return null;
    d = named[1]; m = String(MONTHS.indexOf(named[2].slice(0, 3).toLowerCase()) + 1); y = named[3].padStart(4, '20');
  }
  const iso = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  const day = new Date(`${iso}T00:00:00.000Z`);
  return !Number.isNaN(day.getTime()) && day.toISOString().startsWith(iso) ? day.toISOString() : null;
};

/** Both kinds of file become rows of text. */
const readFile = async (file) => {
  if (/\.csv$/i.test(file.name)) return parseCsv(await file.text());
  if (!/\.xlsx$/i.test(file.name)) throw new Error('Choose an .xlsx or .csv file. An older .xls file must be saved as .xlsx first.');
  const { readSheet } = await import('read-excel-file/browser');
  const rows = await readSheet(file).catch(() => { throw new Error('This Excel file could not be opened. Save it again as .xlsx and retry.'); });
  return rows.map((row) => row.map((v) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? '').trim())));
};

const readRows = ([head = [], ...rows], existing, { certificate_issuers: issuers, certificate_instructors: instructors }) => {
  const names = head.map((h) => COLUMN_OF[plain(h)]);
  const lacking = ['student_id', 'recipient_name', 'course_title', 'issue_date'].filter((c) => !names.includes(c));
  if (lacking.length) return { items: [], problems: [`The first row must name the columns. Missing: ${lacking.map(headingOf).join(', ')}`] };
  const problems = [], items = [];
  rows.forEach((row, i) => {
    if (!row.some(Boolean)) return;
    const cell = (c) => row[names.indexOf(c)] || '';
    const errors = [];
    if (!cell('recipient_name')) errors.push('no name');
    if (!cell('course_title')) errors.push('no course');
    const values = { student_id: cell('student_id'), recipient_name: cell('recipient_name'), course_title: cell('course_title'), cohort: cell('cohort'), instructor: cell('instructor') || instructors, status: 'valid' };
    values.issue_date = isoDay(cell('issue_date'));
    if (!values.issue_date) errors.push('Issue date must look like 1 Mar 2026');
    let made;
    try { made = makeItem(values, [...existing, ...items.map((x) => ({ ...x.values, id: x.id }))], issuers); } catch (error) { errors.push(error.message); }
    if (errors.length) problems.push(`Row ${i + 2}: ${errors.join('; ')}`); else items.push(made);
  });
  if (!items.length && !problems.length) problems.push('There are no filled rows under the headings.');
  return { items, problems };
};

const nameOf = (c) => [c.course_title, c.cohort].filter(Boolean).join(', ');
/** Certificates grouped by course and cohort, newest first. Courses added by hand that have no certificates yet come before them. */
const coursesIn = (certificates, added = []) => {
  const groups = new Map(added.map((c) => [courseKey(c), { key: courseKey(c), name: nameOf(c), course: c, items: [] }]));
  certificates.forEach((c) => {
    const key = courseKey(c);
    if (!groups.has(key)) groups.set(key, { key, name: nameOf(c), course: c, items: [] });
    groups.get(key).items.push(c);
  });
  const latest = (g) => (g.items.length ? Math.max(...g.items.map((c) => new Date(c.issue_date || 0))) : Number.MAX_SAFE_INTEGER);
  return [...groups.values()].sort((a, b) => latest(b) - latest(a) || a.name.localeCompare(b.name));
};

function Courses({ items, added, onOpen, onRemove }) {
  return (
    <ul className="grid gap-4 lg:grid-cols-2">{coursesIn(items, added).map(({ key, name, course, items: list }) => {
      const c = list[0] || course;
      const days = [...new Set(list.map((x) => formatDay(x.issue_date)))];
      return (
        <li key={key} className="relative">
          <button type="button" onClick={() => onOpen(key)} className="group flex h-full w-full items-center gap-5 rounded-3xl bg-white p-5 text-left shadow-card transition duration-200 hover:-translate-y-0.5 hover:shadow-lift sm:p-6">
            <span className="min-w-0 flex-1">
              <span className="block font-heading text-lg font-bold leading-snug text-primary-950">{c.course_title}</span>
              {c.cohort && <span className="mt-1 block font-semibold text-primary-600">{c.cohort}</span>}
              <span className="mt-1.5 block text-sm text-gray-600">{!list.length ? 'No certificates yet' : `${list.length} ${list.length === 1 ? 'certificate' : 'certificates'}, ${days.length === 1 ? `issued ${days[0]}` : `${days.length} issue dates`}`}</span>
              {c.instructor && <span className="mt-0.5 block text-sm text-gray-600">{readInstructors(c.instructor).map((p) => p.name).join(' and ')}</span>}
            </span>
            <ChevronRight className="h-6 w-6 shrink-0 text-primary-500 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </button>
          {!list.length && <button type="button" className="icon-btn absolute right-3 top-3 hover:!bg-red-50 hover:!text-red-700" aria-label={`Remove ${name}`} title="Remove" onClick={() => onRemove(key, name)}><Trash2 className="h-[1.1rem] w-[1.1rem]" /></button>}
        </li>
      );
    })}</ul>
  );
}

function AddCourse({ certificates, onClose }) {
  const { fetchData, saveSettings, settings } = useData();
  const [form, setForm] = useState({ course_title: '', cohort: '', instructor: settings.certificate_instructors });
  const [saving, setSaving] = useState(false);
  const input = (name) => ({ className: 'field', value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) });
  const save = async (e) => {
    e.preventDefault();
    const course = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]));
    if (!course.course_title) { toast.error('Course name is empty'); return; }
    setSaving(true);
    try {
      // Read the list again first, so a course another admin has just added is kept.
      const { courses = [] } = await fetchData('settings');
      if ([...courses, ...certificates].some((c) => courseKey(c) === courseKey(course))) throw new Error(`"${nameOf(course)}" is already in the list`);
      await saveSettings({ courses: [...courses, course] });
      toast.success(`${nameOf(course)} added`);
      onClose();
    } catch (error) { toast.error(error.message); setSaving(false); }
  };
  return (
    <Modal title="Add course" small onClose={onClose}>
      <form onSubmit={save} className="space-y-5 p-5">
        <label className="block"><span className="label">Course name *</span><input required maxLength={150} placeholder="ETAP" {...input('course_title')} /></label>
        <label className="block"><span className="label">Cohort</span><input maxLength={80} placeholder="2nd Cohort" {...input('cohort')} /></label>
        <label className="block"><span className="label">Instructors</span><textarea rows={3} placeholder="Name (Designation) and Name (Designation)" {...input('instructor')} /></label>
        <p className="text-sm text-gray-600">Open the course afterwards to add its certificates. These details are filled in for you.</p>
        <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Add course'}</button></div>
      </form>
    </Modal>
  );
}

function Import({ existing, onClose, onDone }) {
  const { createMany, settings } = useData();
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const choose = async (e) => {
    const file = e.target.files[0];
    setResult(null);
    if (!file) return;
    try { setResult(readRows(await readFile(file), existing, settings)); } catch (error) { setResult({ items: [], problems: [error.message] }); }
  };
  const save = async () => {
    setSaving(true);
    try {
      await createMany('certificates', result.items);
      toast.success(`${result.items.length} ${result.items.length === 1 ? 'certificate' : 'certificates'} added`);
      onDone();
    } catch (error) { toast.error(error.message); setSaving(false); }
  };
  return (
    <Modal title="Import certificates" small onClose={onClose}>
      <div className="space-y-5 p-5">
        <p>Download the Excel file, fill in one row per certificate, then choose it below. Certificates are filed under the course name and cohort in the file, so one file can hold several courses. Leave Instructors empty to use {readInstructors(settings.certificate_instructors).map((p) => p.name).join(' and ')}.</p>
        <div className="flex flex-wrap items-center gap-3">
          <a className="btn-secondary" href="/certificate-template.xlsx" download="SESG-certificates.xlsx"><FileSpreadsheet className="h-4 w-4" />Download Excel template</a>
          <button className="text-link text-sm" onClick={() => download('SESG-certificates.csv', `\uFEFF${HEADINGS.join(',')}\n`, 'text/csv;charset=utf-8')}>or an empty CSV</button>
        </div>
        <label className="block"><span className="label">Filled Excel or CSV file</span><input type="file" accept=".xlsx,.csv" className="field" onChange={choose} /></label>
        {result && result.problems.length === 0 && (
          <div className="rounded-lg bg-primary-50 p-3 text-primary-900">
            <p>{result.items.length} {result.items.length === 1 ? 'certificate is' : 'certificates are'} ready to add:</p>
            <ul className="mt-1 max-h-40 list-disc overflow-y-auto pl-5 text-sm">{coursesIn(result.items.map((i) => i.values)).map((c) => <li key={c.key}>{c.name}: {c.items.length}</li>)}</ul>
          </div>
        )}
        {result?.problems.length > 0 && <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800"><p className="font-semibold">Fix these and choose the file again. Nothing has been added.</p><ul className="mt-1 max-h-40 list-disc overflow-y-auto pl-5">{result.problems.map((p) => <li key={p}>{p}</li>)}</ul></div>}
        <div className="flex justify-end gap-2"><button className="btn-secondary" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={saving || !result?.items.length || result.problems.length > 0} onClick={save}>{saving ? 'Adding...' : 'Add certificates'}</button></div>
      </div>
    </Modal>
  );
}

const linkFor = (c) => `${window.location.origin}/verify/${c.student_id}`;

function Qr({ certificate, onClose }) {
  const [src, setSrc] = useState('');
  const link = linkFor(certificate);
  React.useEffect(() => {
    import('qrcode').then(({ default: qr }) => qr.toDataURL(link, { width: 800, margin: 2, color: { dark: '#0d1331' } })).then(setSrc).catch(() => toast.error('Could not draw the QR code'));
  }, [link]);
  return (
    <Modal title="Verification QR code" small onClose={onClose}>
      <div className="p-5 text-center">
        {src && <img src={src} alt={`QR code for ${link}`} className="mx-auto w-60" />}
        <p className="font-semibold">{certificate.recipient_name}</p><p className="break-all text-sm text-gray-600">{link}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button className="btn-secondary" onClick={() => navigator.clipboard.writeText(link).then(() => toast.success('Link copied'), () => toast.error('Copying was blocked by the browser'))}>Copy link</button>
          {src && <a className="btn-primary" href={src} download={`SESG-${certificate.student_id}.png`}><Download className="h-4 w-4" />Download PNG</a>}
        </div>
      </div>
    </Modal>
  );
}

const csvCell = (v) => { const s = String(v ?? ''); return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
const exportCsv = (items) => {
  const head = [...COLUMNS, 'status', 'verify_link'];
  const rows = items.map((c) => head.map((k) => csvCell(k === 'verify_link' ? linkFor(c) : k.endsWith('_date') ? (c[k] || '').slice(0, 10) : c[k])).join(','));
  download('sesg-certificates.csv', `\uFEFF${[head.join(','), ...rows].join('\n')}`, 'text/csv;charset=utf-8');
};

export default function AdminCertificates() {
  const { certificates, fetchData, saveSettings, settings } = useData();
  const [params, setParams] = useSearchParams();
  const [qr, setQr] = useState(null);
  const [importing, setImporting] = useState(null);
  const [adding, setAdding] = useState(false);
  const added = settings.courses || [];
  const course = params.get('course');
  const inside = (c) => courseKey(c) === course;
  const first = course ? certificates.find(inside) || added.find(inside) : null;
  // A new certificate inside a course starts with that course's details
  const startWith = !first ? { instructor: settings.certificate_instructors } : { course_title: first.course_title, cohort: first.cohort || '', instructor: first.instructor || settings.certificate_instructors, ...(first.issue_date && { issue_date: first.issue_date.slice(0, 10) }) };
  const removeCourse = async (key, name) => {
    if (!window.confirm(`Remove "${name}" from the list?`)) return;
    try {
      const { courses = [] } = await fetchData('settings');
      await saveSettings({ courses: courses.filter((c) => courseKey(c) !== key) });
      toast.success(`${name} removed`);
    } catch (error) { toast.error(error.message); }
  };
  return (
    <>
      <CrudPage key={course || 'all'} type="certificates" Icon={BadgeCheck} title={first ? nameOf(first) : 'Certificates'} searchLabel={course ? 'Search by name or BRACU ID in this course' : 'Search by name, BRACU ID, course or cohort'} noun="Certificate" fields={FIELDS} makeItem={(values, items) => makeItem(values, items, settings.certificate_issuers)}
        within={course ? inside : undefined} startWith={startWith} overview={course ? undefined : (items) => <Courses items={items} added={added} onOpen={(key) => setParams({ course: key })} onRemove={removeCourse} />} keepOverview={added.length > 0}
        back={course && <button type="button" className="btn-secondary mb-4" onClick={() => setParams({})}><ArrowLeft className="h-4 w-4" />All courses</button>}
        tabField="status" tabs={[{ id: 'valid', name: 'Valid' }, { id: 'revoked', name: 'Revoked' }]} searchIn={['student_id', 'recipient_name', 'course_title', 'cohort', 'instructor']}
        sort={(a, b) => new Date(b.issue_date || 0) - new Date(a.issue_date || 0) || (a.recipient_name || '').localeCompare(b.recipient_name || '')}
        actions={(state) => (<>
          {!course && <button className="btn-secondary" disabled={state.loading} onClick={() => setAdding(true)}><FolderPlus className="h-4 w-4" />Add course</button>}
          <button className="btn-secondary" onClick={() => setImporting(state)}><Upload className="h-4 w-4" />Import Excel or CSV</button>
          <button className="btn-secondary" disabled={!state.items.length} onClick={() => exportCsv(course ? state.items.filter(inside) : state.items)}><Download className="h-4 w-4" />Export CSV</button>
        </>)}
        render={(c) => <Row title={c.recipient_name} badges={c.status === 'revoked' && <span className="chip bg-red-100 text-red-800">Revoked</span>}>BRACU ID {c.student_id}, issued {formatDay(c.issue_date)}{!course && `, ${nameOf(c)}`}</Row>}
        rowActions={(c) => <button className="icon-btn" aria-label={`QR code for ${c.recipient_name}`} onClick={() => setQr(c)}><QrCode className="h-4 w-4" /></button>} />
      {qr && <Qr certificate={qr} onClose={() => setQr(null)} />}
      {adding && <AddCourse certificates={certificates} onClose={() => setAdding(false)} />}
      {importing && <Import existing={importing.items} onClose={() => setImporting(null)} onDone={() => { importing.reload(); setImporting(null); }} />}
    </>
  );
}
