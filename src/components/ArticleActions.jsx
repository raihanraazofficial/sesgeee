import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Check, FileArchive, FileDown, FileText, Link2, LoaderCircle, Mail, Printer, Share2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { BRAND_ICONS } from '@/data/brandIcons';
import { download, formatDate } from '@/lib/utils';
import { toPlainText } from './ArticleContent';

const pop = { hidden: { opacity: 0, rotateY: -100, scale: 0.6 }, shown: { opacity: 1, rotateY: 0, scale: 1, transition: { type: 'spring', stiffness: 170, damping: 13 } } };

export default function ArticleActions({ item, what = 'article', html = '', cover, photos = [] }) {
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(null);
  const url = window.location.origin + window.location.pathname;
  const u = encodeURIComponent(url), t = encodeURIComponent(item.title || '');
  const targets = [
    ['facebook', 'Facebook', `https://www.facebook.com/sharer/sharer.php?u=${u}`, 'bg-[#0866ff]'], ['whatsapp', 'WhatsApp', `https://wa.me/?text=${t}%20${u}`, 'bg-[#128c4a]'],
    ['linkedin', 'LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${u}`, 'bg-[#0a66c2]'], ['x', 'X', `https://twitter.com/intent/tweet?text=${t}&url=${u}`, 'bg-black'],
    ['email', 'Email', `mailto:?subject=${t}&body=${u}`, 'bg-primary-600'],
  ];
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { toast.error('Copying was blocked by the browser'); }
  };
  const asText = () => {
    const parts = [item.title, [`By ${item.author || 'SESG'}`, formatDate(item.published_date)].filter(Boolean).join(', '), item.excerpt, toPlainText(item.content), item.tags?.length ? `Topics: ${item.tags.join(', ')}` : '', `Source: ${url}`];
    return parts.filter(Boolean).join('\n\n');
  };
  const save = async (kind) => {
    if (busy) return;
    setBusy(kind);
    try {
      const { canWrite, fileName, makePdf, makeZip } = await import('@/lib/articleFiles');
      const name = fileName(item);
      if (kind === 'text') { download(`${name}.txt`, asText(), 'text/plain;charset=utf-8'); return; }
      const writable = canWrite(item, html);
      if (kind === 'pdf' && !writable) { window.print(); return; } // the browser knows letters and formulas that our writer does not
      const inText = new Set([...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('img')].map((i) => i.getAttribute('src')));
      const pdf = writable ? await makePdf({ item, html, cover, photos: photos.filter((p) => !inText.has(p.src) && p.src !== cover), date: formatDate(item.published_date), url }) : null;
      if (kind === 'pdf') { download(`${name}.pdf`, pdf, 'application/pdf'); return; }
      const zip = await makeZip({ name, pdf, text: asText(), photos: photos.length ? photos : cover ? [{ src: cover, alt: 'cover' }] : [] });
      download(`${name}.zip`, zip.data, 'application/zip');
      if (zip.missing) toast.info(`${zip.missing} photo${zip.missing > 1 ? 's' : ''} could not be added to the ZIP.`);
    } catch (error) { console.error(error); toast.error('The file could not be made. Please try again.'); } finally { setBusy(null); }
  };
  const big = 'inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-xl px-5 font-semibold transition-colors disabled:opacity-70 sm:w-auto sm:flex-1';
  const icon = (kind, Icon) => (busy === kind ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <Icon className="h-5 w-5" />);
  const quiet = 'inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm font-semibold text-primary-100 transition-colors hover:bg-white/10 hover:text-white';
  return (
    <motion.section aria-label={`Share this ${what}`} initial="hidden" whileInView="shown" viewport={{ once: true }} variants={{ shown: { transition: { staggerChildren: 0.07 } } }} className="no-print rounded-3xl bg-primary-950 p-6 text-white sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-5">
        <h2 className="text-xl font-bold text-white">Share this {what}</h2>
        <ul className="flex flex-wrap gap-2.5" style={{ perspective: 600 }}>
          {targets.map(([key, name, href, colour]) => (
            <motion.li key={key} variants={pop} whileHover={{ y: -5, rotateY: 360, transition: { duration: 0.55 } }} whileTap={{ scale: 0.88 }}>
              <a href={href} {...(key !== 'email' && { target: '_blank', rel: 'noopener noreferrer' })} title={name} aria-label={`Share by ${name}`} className={`grid h-12 w-12 place-items-center rounded-xl text-white ring-1 ring-white/20 ${colour}`}>
                {BRAND_ICONS[key] ? <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true"><path d={BRAND_ICONS[key]} /></svg> : <Mail className="h-5 w-5" />}
              </a>
            </motion.li>
          ))}
        </ul>
      </div>
      <div className="mt-6 flex items-center gap-2 rounded-xl bg-white/10 p-1.5 pl-4">
        <Link2 className="h-5 w-5 shrink-0 text-sun-400" aria-hidden="true" /><span className="min-w-0 flex-1 truncate text-sm">{url.replace(/^https?:\/\//, '')}</span>
        <button className="btn-sun !min-h-[42px] !px-4" onClick={copy}>{copied ? <><Check className="h-4 w-4" />Copied</> : 'Copy link'}</button>
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <button className={`${big} bg-sun-400 text-primary-950 hover:bg-sun-300`} disabled={!!busy} onClick={() => save('pdf')}>{icon('pdf', FileDown)}{busy === 'pdf' ? 'Making the PDF...' : 'Download PDF'}</button>
        {(photos.length > 0 || cover) && <button className={`${big} bg-white/10 text-white ring-1 ring-white/25 hover:bg-white/20`} disabled={!!busy} onClick={() => save('zip')}>{icon('zip', FileArchive)}{busy === 'zip' ? 'Packing...' : `Download ZIP${photos.length ? ` with ${photos.length} photo${photos.length > 1 ? 's' : ''}` : ''}`}</button>}
      </div>
      <div className="-mx-3 mt-3 flex flex-wrap">
        {navigator.share && <button className={quiet} onClick={() => navigator.share({ title: item.title, url }).catch(() => {})}><Share2 className="h-4 w-4" />More options</button>}
        <button className={quiet} onClick={() => window.print()}><Printer className="h-4 w-4" />Print</button>
        <button className={quiet} onClick={() => save('text')}><FileText className="h-4 w-4" />Download text</button>
      </div>
    </motion.section>
  );
}
