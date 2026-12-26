import React, { useState } from 'react';
import { BadgeCheck, Download, FileSpreadsheet, QrCode, Upload } from 'lucide-react';
import { toast } from 'react-toastify';
import { useData } from '@/contexts/DataContext';
import CrudPage, { Row } from '@/components/admin/CrudPage';
import Modal from '@/components/Modal';
import { download, formatDay, newCertificateId, parseCsv, studentId } from '@/lib/utils';

const today = () => new Date().toISOString().slice(0, 10);
const FIELDS = [
  { name: 'student_id', label: 'BRACU ID', required: true, fixed: true, placeholder: '20301001', hint: 'People type this to verify. It cannot be changed after saving.' },
  { name: 'recipient_name', label: 'Name on the certificate', required: true }, { name: 'course_title', label: 'Course', required: true, wide: true },
  { name: 'start_date', label: 'Course started', type: 'date' }, { name: 'end_date', label: 'Course ended', type: 'date' },
  { name: 'issue_date', label: 'Issued on', type: 'date', required: true, initial: today }, { name: 'instructor', label: 'Instructor' }, { name: 'grade', label: 'Result or grade' }, { name: 'certificate_no', label: 'Printed certificate number', hint: 'Only if the certificate has one.' },
  { name: 'status', label: 'Status', type: 'select', initial: 'valid', options: [['valid', 'Valid'], ['revoked', 'Revoked']], hint: 'Everything on this form is shown to anyone who enters this BRACU ID.' },
];
const COLUMNS = ['student_id', 'recipient_name', 'course_title', 'start_date', 'end_date', 'issue_date', 'instructor', 'grade', 'certificate_no'];
const HEADINGS = ['BRACU ID', 'Full name', 'Course name', 'Start date', 'End date', 'Issue date', 'Instructor', 'Result or grade', 'Certificate number'];
const plain = (heading) => String(heading ?? '').toLowerCase().replace(/[^a-z]+/g, '_').replace(/^_|_$/g, '');
// The template's headings and the ones used by Export CSV both work
const COLUMN_OF = Object.fromEntries(COLUMNS.flatMap((name, i) => [[name, name], [plain(HEADINGS[i]), name]]));
const headingOf = (column) => HEADINGS[COLUMNS.indexOf(column)];

const makeItem = (values, items) => ({ id: newCertificateId(values, items), values: { ...values, student_id: studentId(values.student_id) } });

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

const readRows = ([head = [], ...rows], existing) => {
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
    const values = { student_id: cell('student_id'), certificate_no: cell('certificate_no'), recipient_name: cell('recipient_name'), course_title: cell('course_title'), instructor: cell('instructor'), grade: cell('grade'), status: 'valid' };
    ['start_date', 'end_date', 'issue_date'].forEach((c) => {
      values[c] = cell(c) ? isoDay(cell(c)) : null;
      if ((cell(c) || c === 'issue_date') && !values[c]) errors.push(`${headingOf(c)} must look like 1 Mar 2026`);
    });
    if (values.start_date && values.end_date && values.end_date < values.start_date) errors.push('End date is before Start date');
    let made;
    try { made = makeItem(values, [...existing, ...items.map((x) => ({ ...x.values, id: x.id }))]); } catch (error) { errors.push(error.message); }
    if (errors.length) problems.push(`Row ${i + 2}: ${errors.join('; ')}`); else items.push(made);
  });
  if (!items.length && !problems.length) problems.push('There are no filled rows under the headings.');
  return { items, problems };
};

function Import({ existing, onClose, onDone }) {
  const { createMany } = useData();
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const choose = async (e) => {
    const file = e.target.files[0];
    setResult(null);
    if (!file) return;
    try { setResult(readRows(await readFile(file), existing)); } catch (error) { setResult({ items: [], problems: [error.message] }); }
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
        <p>Download the Excel file, fill in one row per certificate with the course name and its dates, then choose it below. Someone who took two courses gets two rows.</p>
        <div className="flex flex-wrap items-center gap-3">
          <a className="btn-secondary" href="/certificate-template.xlsx" download="SESG-certificates.xlsx"><FileSpreadsheet className="h-4 w-4" />Download Excel template</a>
          <button className="text-link text-sm" onClick={() => download('SESG-certificates.csv', `\uFEFF${HEADINGS.join(',')}\n`, 'text/csv;charset=utf-8')}>or an empty CSV</button>
        </div>
        <label className="block"><span className="label">Filled Excel or CSV file</span><input type="file" accept=".xlsx,.csv" className="field" onChange={choose} /></label>
        {result && result.problems.length === 0 && <p className="rounded-lg bg-primary-50 p-3 text-primary-900">{result.items.length} {result.items.length === 1 ? 'certificate is' : 'certificates are'} ready to add.</p>}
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
  const [qr, setQr] = useState(null);
  const [importing, setImporting] = useState(null);
  return (
    <>
      <CrudPage type="certificates" Icon={BadgeCheck} title="Certificates" noun="Certificate" fields={FIELDS} makeItem={makeItem}
        tabField="status" tabs={[{ id: 'valid', name: 'Valid' }, { id: 'revoked', name: 'Revoked' }]} searchIn={['student_id', 'recipient_name', 'certificate_no', 'course_title']}
        sort={(a, b) => new Date(b.issue_date || 0) - new Date(a.issue_date || 0) || (a.recipient_name || '').localeCompare(b.recipient_name || '')}
        actions={(state) => (<>
          <button className="btn-secondary" onClick={() => setImporting(state)}><Upload className="h-4 w-4" />Import Excel or CSV</button>
          <button className="btn-secondary" disabled={!state.items.length} onClick={() => exportCsv(state.items)}><Download className="h-4 w-4" />Export CSV</button>
        </>)}
        render={(c) => <Row title={c.recipient_name} badges={c.status === 'revoked' && <span className="chip bg-red-100 text-red-800">Revoked</span>}>{c.course_title}, issued {formatDay(c.issue_date)}, BRACU ID {c.student_id}</Row>}
        rowActions={(c) => <button className="icon-btn" aria-label={`QR code for ${c.recipient_name}`} onClick={() => setQr(c)}><QrCode className="h-4 w-4" /></button>} />
      {qr && <Qr certificate={qr} onClose={() => setQr(null)} />}
      {importing && <Import existing={importing.items} onClose={() => setImporting(null)} onDone={() => { importing.reload(); setImporting(null); }} />}
    </>
  );
}
