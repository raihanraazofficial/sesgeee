import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { BadgeCheck, Check, Hourglass, IdCard, Link2, RotateCw, SearchX, X } from 'lucide-react';
import { toast } from 'react-toastify';
import { useData } from '@/contexts/DataContext';
import { Loading, PageHeader } from '@/components/common';
import { keepTrying, persistently } from '@/lib/retry';
import { readInstructors } from '@/lib/instructors';
import { CONTACT_EMAIL, certificateSlots, cn, formatDay, studentId } from '@/lib/utils';

const HEX = { clipPath: 'polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)' };

const Seal = ({ revoked }) => (
  <motion.div aria-hidden="true" initial={{ scale: 2.2, rotate: -50, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 13, delay: 0.45 }} className="relative grid h-28 w-32 shrink-0 place-items-center sm:h-32 sm:w-36">
    <span className={cn('absolute inset-0', revoked ? 'bg-red-700' : 'bg-primary-600')} style={HEX} /><span className="absolute inset-1.5 bg-white" style={HEX} /><span className={cn('absolute inset-3', revoked ? 'bg-red-700' : 'bg-primary-600')} style={HEX} />
    <span className="relative text-center font-heading text-sm font-bold text-white">{revoked ? <X className="mx-auto h-9 w-9" strokeWidth={3} /> : <Check className="mx-auto h-9 w-9 text-sun-400" strokeWidth={3.5} />}{revoked ? 'Revoked' : 'Verified'}</span>
  </motion.div>
);

/** Opens this same result when scanned from a screenshot or a printed copy. */
function ResultCode({ id }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let current = true;
    import('qrcode').then(({ default: qr }) => qr.toDataURL(`${window.location.origin}/verify/${id}`, { width: 360, margin: 0, color: { dark: '#0b1233' } })).then((url) => current && setSrc(url)).catch(() => {});
    return () => { current = false; };
  }, [id]);
  return (
    <figure className="flex shrink-0 items-center gap-4 rounded-2xl bg-primary-50 p-4 sm:flex-col sm:gap-2">
      <span className="grid h-28 w-28 place-items-center bg-white p-2">{src && <img src={src} alt={`QR code that opens the result for ${id}`} className="h-full w-full" />}</span>
      <figcaption className="text-sm font-semibold text-primary-900">Scan to verify</figcaption>
    </figure>
  );
}

const People = ({ list, beside }) => (
  <ul className={cn('mt-2 grid gap-x-8 gap-y-4', beside && 'sm:grid-cols-2')}>
    {list.map(({ name, role }) => <li key={name}><p className="text-lg font-semibold leading-snug text-primary-950">{name}</p>{role && <p className="text-gray-600">{role}</p>}</li>)}
  </ul>
);

function Certificate({ certificate: c, issuers, index }) {
  const revoked = c.status === 'revoked';
  const instructors = readInstructors(c.instructor);
  const rows = [
    ['BRACU ID', c.student_id], ['Issued on', formatDay(c.issue_date)], ['Cohort', c.cohort],
  ].filter(([, v]) => v);
  return (
    <div className="-mx-4 overflow-x-clip px-4"><motion.article initial={{ opacity: 0, rotateX: -30, y: 50 }} animate={{ opacity: 1, rotateX: 0, y: 0 }} transition={{ type: 'spring', stiffness: 90, damping: 15, delay: index * 0.12 }} style={{ transformPerspective: 1100 }} className="relative overflow-hidden rounded-3xl bg-white p-3 shadow-lift">
      <div className={cn('relative rounded-2xl border-2 p-5 sm:p-9', revoked ? 'border-red-700' : 'border-primary-600')}>
        <div className="flex items-center justify-between gap-3 border-b border-gray-200 pb-6">
          <img src="/bracu-logo.webp" width="183" height="168" alt="BRAC University" className="h-14 w-auto sm:h-20" />
          <img src="/bsrm-logo.png" width="228" height="66" alt="BSRM School of Engineering" className="h-8 w-auto sm:h-11" />
          <div className="flex items-center gap-3"><img src="/sesg-mark.svg" alt="SESG" className="h-14 w-14 sm:h-20 sm:w-20" /><p className="hidden font-heading text-sm font-semibold leading-snug text-primary-950 sm:block">Sustainable Energy &amp;<br />Smart Grid Research Group</p></div>
        </div>
        <div className="flex flex-col-reverse gap-6 py-7 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className={cn('text-lg font-semibold', revoked ? 'text-red-700' : 'text-primary-600')}>{revoked ? 'This certificate has been revoked' : 'This is to certify that'}</h2>
            <p className="mt-2 break-words font-heading text-3xl font-bold leading-tight text-primary-950 sm:text-[2.6rem]">{c.recipient_name}</p>
            <p className="mt-3 text-lg">{revoked ? 'was issued a certificate for' : 'has successfully completed'} <strong className="font-semibold text-primary-950">{c.course_title}</strong></p>
          </div>
          <Seal revoked={revoked} />
        </div>
        <dl className="grid gap-x-8 border-t border-gray-200 pt-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map(([k, v]) => <div key={k} className="py-3"><dt className="text-sm text-gray-600">{k}</dt><dd className="break-words text-lg font-semibold text-primary-950">{v}</dd></div>)}
        </dl>
        {instructors.length > 0 && (
          <div className="mt-3 border-t border-gray-200 pt-6">
            <h3 className="text-sm font-normal text-gray-600">Instructors</h3>
            <People list={instructors} beside />
          </div>
        )}
        <div className="mt-6 flex flex-col gap-6 border-t border-gray-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-normal text-gray-600">Issued by</h3>
            <People list={(c.issued_by?.length ? c.issued_by : issuers).map((line) => { const [name, ...role] = line.split(';'); return { name: name.trim(), role: role.join(';').trim() }; })} />
          </div>
          <ResultCode id={c.student_id} />
        </div>
        {revoked && <p className="mt-4 rounded-xl bg-red-50 p-4 text-red-900">It should no longer be accepted. Contact {CONTACT_EMAIL} with any questions.</p>}
      </div>
    </motion.article></div>
  );
}

export default function Verify() {
  const { number = '' } = useParams();
  const navigate = useNavigate();
  const { fetchItems, settings } = useData();
  const id = studentId(number);
  const [input, setInput] = useState(number);
  const [{ state, certificates }, setResult] = useState({ state: 'idle' });

  const check = useCallback(() => {
    if (!id) { setResult({ state: 'idle' }); return undefined; }
    let current = true;
    setResult({ state: 'loading' });
    // The register has no copy anywhere else: a few quick tries, then on and on in the background.
    const wanted = () => current;
    const ask = () => fetchItems('certificates', certificateSlots(id));
    const show = (slots) => {
      if (!current || !slots) return;
      const found = slots.sort((a, b) => new Date(b.issue_date || 0) - new Date(a.issue_date || 0));
      setResult(found.length ? { state: 'found', certificates: found } : { state: 'missing' });
    };
    persistently(ask, { wanted }).then(show).catch(() => {
      if (!current) return;
      setResult({ state: 'failed' });
      keepTrying(ask, wanted).then(show);
    });
    return () => { current = false; };
  }, [fetchItems, id]);
  useEffect(() => { setInput(number); return check(); }, [check, number]);

  const submit = (e) => {
    e.preventDefault();
    const next = studentId(input);
    if (!next) return;
    if (next === id) check(); else navigate(`/verify/${next}`);
  };
  const copy = () => navigator.clipboard.writeText(window.location.href).then(() => toast.success('Link copied'), () => toast.error('Copying was blocked by the browser'));

  return (
    <div className="bg-gray-50">
      <PageHeader title="Verify a Certificate" model="verify" seo={{ hidden: Boolean(id) }}><p>Enter a BRACU ID to see the course certificates SESG has issued to that person.</p></PageHeader>
      <section className="relative z-10 mx-auto min-h-[420px] max-w-4xl px-4 pb-20 sm:px-6">
        <form onSubmit={submit} className="enter relative z-10 -mt-14 rounded-3xl bg-white p-5 shadow-lift sm:p-8">
          <label className="mb-3 block font-heading text-xl font-bold text-primary-950" htmlFor="certificate">BRACU ID</label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1"><IdCard className="pointer-events-none absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 text-primary-500" aria-hidden="true" />
              <input id="certificate" className="field !rounded-xl !py-4 !pl-14 font-heading !text-xl font-semibold uppercase tracking-wide placeholder:font-sans placeholder:!text-lg placeholder:font-normal placeholder:normal-case placeholder:tracking-normal" autoComplete="off" autoCapitalize="characters" spellCheck="false" placeholder="For example 20301001" value={input} onChange={(e) => setInput(e.target.value)} /></div>
            <button className="btn-sun !rounded-xl px-9 !text-lg" disabled={!studentId(input) || state === 'loading'}><BadgeCheck className="h-6 w-6" />Verify</button>
          </div>
          {state === 'idle' && <p className="mt-4 text-gray-600">The result comes straight from the SESG register. If something looks wrong, email <a className="text-link" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>}
        </form>
        <div className="mt-10" role="status">
          {state === 'loading' && <Loading text="Checking the register..." />}
          {state === 'found' && (
            <>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><p className="text-lg font-semibold text-primary-950">{certificates.length === 1 ? '1 certificate' : `${certificates.length} certificates`} for {id}</p><button className="btn-secondary" onClick={copy}><Link2 className="h-4 w-4" />Copy result link</button></div>
              <div className="space-y-8">{certificates.map((c, i) => <Certificate key={c.id} certificate={c} issuers={settings.certificate_issuers} index={i} />)}</div>
            </>
          )}
          {state === 'failed' && (
            <div className="enter flex flex-col gap-6 rounded-3xl bg-white p-7 shadow-card sm:flex-row sm:p-9">
              <span className="grid h-20 w-[5.6rem] shrink-0 place-items-center bg-primary-600 text-white" style={HEX}><Hourglass className="h-9 w-9" /></span>
              <div><h2 className="text-2xl font-bold">We could not check this ID right now</h2><p className="mt-2 leading-relaxed">The certificate register did not answer. <strong>This says nothing about the certificate itself.</strong> This page keeps trying by itself while it is open. You can also come back later today, or email <a className="text-link" href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Certificate check for ${id}`)}`}>{CONTACT_EMAIL}</a> and we will check it for you.</p>
                <button type="button" className="btn-primary mt-5" onClick={check}><RotateCw className="h-4 w-4" />Try again now</button></div>
            </div>
          )}
          {state === 'missing' && (
            <div className="enter flex flex-col gap-6 rounded-3xl bg-white p-7 shadow-card sm:flex-row sm:p-9">
              <span className="grid h-20 w-[5.6rem] shrink-0 place-items-center bg-sun-400 text-primary-950" style={HEX}><SearchX className="h-9 w-9" /></span>
              <div><h2 className="text-2xl font-bold">No certificate found for this ID</h2><p className="mt-2 leading-relaxed">We have no record of <strong className="break-all">{id}</strong>. Check the ID for typing mistakes. If it is correct and you completed a course with us, email {CONTACT_EMAIL} so we can look into it.</p></div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
