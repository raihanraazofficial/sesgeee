import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Download, Link2, Mail, Printer, Share2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { BRAND_ICONS } from '@/data/brandIcons';
import { download, formatDate } from '@/lib/utils';
import { toPlainText } from './ArticleContent';

const pop = { hidden: { opacity: 0, rotateY: -100, scale: 0.6 }, shown: { opacity: 1, rotateY: 0, scale: 1, transition: { type: 'spring', stiffness: 170, damping: 13 } } };

export default function ArticleActions({ item, what = 'article' }) {
  const [copied, setCopied] = useState(false);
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
  const save = () => {
    const parts = [item.title, [`By ${item.author || 'SESG'}`, formatDate(item.published_date)].filter(Boolean).join(', '), item.excerpt, toPlainText(item.content), item.tags?.length ? `Topics: ${item.tags.join(', ')}` : '', `Source: ${url}`];
    download(`SESG-${(item.title || 'article').replace(/[^a-z0-9]+/gi, '-').slice(0, 50)}.txt`, parts.filter(Boolean).join('\n\n'), 'text/plain;charset=utf-8');
  };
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
      <div className="-mx-3 mt-3 flex flex-wrap">
        {navigator.share && <button className={quiet} onClick={() => navigator.share({ title: item.title, url }).catch(() => {})}><Share2 className="h-4 w-4" />More options</button>}
        <button className={quiet} onClick={() => window.print()}><Printer className="h-4 w-4" />Print or save as PDF</button>
        <button className={quiet} onClick={save}><Download className="h-4 w-4" />Download text</button>
      </div>
    </motion.section>
  );
}
