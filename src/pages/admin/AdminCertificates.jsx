import React, { useState } from 'react';
import { BadgeCheck, Download, QrCode, Upload } from 'lucide-react';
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
const TEMPLATE = `${COLUMNS.join(',')}\n20301001,Full Name,Course title,2026-01-05,2026-02-28,2026-03-01,Instructor name,,\n`;

const makeItem = (values, items) => ({ id: newCertificateId(values, items), values: { ...values, student_id: studentId(values.student_id) } });

const isoDay = (value) => {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value);
  if (!m) return null;
  const iso = `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  const d = new Date(`${iso}T00:00:00.000Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(iso) ? d.toISOString() : null;
};

const readRows = (text, existing) => {
  const [head = [], ...rows] = parseCsv(text);
  const names = head.map((h) => h.toLowerCase().replace(/\s+/g, '_'));
  const lacking = ['student_id', 'recipient_name', 'course_title', 'issue_date'].filter((c) => !names.includes(c));
  if (lacking.length) return { items: [], problems: [`The first row must name the columns. Missing: ${lacking.join(', ')}`] };
  const problems = [], items = [];
  rows.forEach((row, i) => {
    const cell = (c) => row[names.indexOf(c)] || '';
    const errors = [];
    if (!cell('recipient_name')) errors.push('no name');
    if (!cell('course_title')) errors.push('no course');
    const values = { student_id: cell('student_id'), certificate_no: cell('certificate_no'), recipient_name: cell('recipient_name'), course_title: cell('course_title'), instructor: cell('instructor'), grade: cell('grade'), status: 'valid' };
    ['start_date', 'end_date', 'issue_date'].forEach((c) => {
      values[c] = cell(c) ? isoDay(cell(c)) : null;
      if ((cell(c) || c === 'issue_date') && !values[c]) errors.push(`${c} must look like 2026-03-01`);
    });
    let made;
    try { made = makeItem(values, [...existing, ...items.map((x) => ({ ...x.values, id: x.id }))]); } catch (error) { errors.push(error.message); }
    if (errors.length) problems.push(`Row ${i + 2}: ${errors.join('; ')}`); else items.push(made);
  });
  return { items, problems };
};

function Import({ existing, onClose, onDone }) {
  const { createMany } = useData();
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const choose = async (e) => { const file = e.target.files[0]; if (file) setResult(readRows(await file.text(), existing)); };
  const save = async () => {
    setSaving(true);
    try {
      await createMany('certificates', result.items);
      toast.success(`${result.items.length} certificates added`);
      onDone();
    } catch (error) { toast.error(error.message); setSaving(false); }
  };
  return (
    <Modal title="Import certificates" small onClose={onClose}>
      <div className="space-y-5 p-5">
        <p>Fill in the template in Excel or Google Sheets, one certificate per row, and save it as "CSV UTF-8". Someone who took two courses gets two rows.</p>
        <button className="btn-secondary" onClick={() => download('certificate-template.csv', `\uFEFF${TEMPLATE}`, 'text/csv;charset=utf-8')}><Download className="h-4 w-4" />Download template</button>
        <label className="block"><span className="label">CSV file</span><input type="file" accept=".csv,text/csv" className="field" onChange={choose} /></label>
        {result && result.problems.length === 0 && <p className="rounded-lg bg-primary-50 p-3 text-primary-900">{result.items.length} certificates are ready to add.</p>}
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
          <button className="btn-secondary" onClick={() => setImporting(state)}><Upload className="h-4 w-4" />Import CSV</button>
          <button className="btn-secondary" disabled={!state.items.length} onClick={() => exportCsv(state.items)}><Download className="h-4 w-4" />Export CSV</button>
        </>)}
        render={(c) => <Row title={c.recipient_name} badges={c.status === 'revoked' && <span className="chip bg-red-100 text-red-800">Revoked</span>}>{c.course_title}, issued {formatDay(c.issue_date)}, BRACU ID {c.student_id}</Row>}
        rowActions={(c) => <button className="icon-btn" aria-label={`QR code for ${c.recipient_name}`} onClick={() => setQr(c)}><QrCode className="h-4 w-4" /></button>} />
      {qr && <Qr certificate={qr} onClose={() => setQr(null)} />}
      {importing && <Import existing={importing.items} onClose={() => setImporting(null)} onDone={() => { importing.reload(); setImporting(null); }} />}
    </>
  );
}
