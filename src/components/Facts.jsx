import React from 'react';
import { ExternalLink } from 'lucide-react';

/** The key facts above a project or an achievement: [icon, name, value] rows, empty ones left out. */
export default function Facts({ label, rows, link, linkText }) {
  const shown = rows.filter(([, , value]) => value);
  if (shown.length < 2 && !link) return null;
  return (
    <section aria-label={label} className="mb-10 rounded-3xl bg-primary-50 p-5 sm:p-7">
      <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">{shown.map(([Icon, name, value]) => (
        <div key={name} className="flex gap-3.5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary-950 text-sun-400"><Icon className="h-5 w-5" aria-hidden="true" /></span>
          <div className="min-w-0"><dt className="text-sm text-gray-600">{name}</dt><dd className="break-words font-semibold leading-snug text-primary-950">{value}</dd></div>
        </div>
      ))}</dl>
      {link && <a href={link} target="_blank" rel="noopener noreferrer" className="btn-primary mt-6">{linkText}<ExternalLink className="h-4 w-4" /></a>}
    </section>
  );
}
