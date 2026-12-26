import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUp, BadgeCheck, Clock, Mail, MapPin, Menu, X } from 'lucide-react';
import { LazyFrame } from './common';
import Backdrop from './three/Backdrop';
import SiteSearch from './SiteSearch';
import { useData } from '@/contexts/DataContext';
import { CONTACT_EMAIL } from '@/lib/utils';

const NAV = [
  ['Home', '/'], ['People', '/people'], ['Research', '/research'], ['Publications', '/publications'],
  ['Projects', '/projects'], ['Achievements', '/achievements'], ['News & Events', '/news'], ['Contact', '/contact'],
];

function Navbar() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const { settings } = useData();
  useEffect(() => setOpen(false), [pathname]);

  const active = (path) => pathname === path || (path !== '/' && pathname.startsWith(`${path}/`))
    || (path === '/news' && /^\/(upcoming-)?events\//.test(pathname));

  return (
    <nav aria-label="Main" className="fixed inset-x-0 top-0 z-50 border-b border-gray-200 bg-white">
      <div className="mx-auto flex h-20 max-w-[88rem] items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3 sm:gap-4">
          <a href="https://www.bracu.ac.bd" target="_blank" rel="noopener noreferrer"><img src="/bracu-logo.png" alt="BRAC University" className="h-14 w-auto" /></a>
          <a href="https://engineering.bracu.ac.bd" target="_blank" rel="noopener noreferrer" className="hidden sm:block"><img src="/bsrm-logo.png" alt="BSRM School of Engineering" className="h-9 w-auto" /></a>
          <Link to="/" className="flex items-center gap-2">
            <img src={settings.logo} alt="" className="h-11 w-11 rounded-lg object-cover" />
            <span className="whitespace-nowrap font-heading text-[11px] font-semibold leading-tight text-primary-950 2xl:text-xs">Sustainable Energy &amp;<br />Smart Grid Research Group</span>
          </Link>
        </div>
        <div className="hidden items-center gap-0.5 xl:flex">
          {NAV.map(([name, path]) => (
            <Link key={path} to={path} aria-current={active(path) ? 'page' : undefined} className="relative whitespace-nowrap px-1.5 py-3 text-[13px] min-[1400px]:px-2 min-[1400px]:text-sm font-semibold text-gray-700 hover:text-primary-600 aria-[current=page]:text-primary-600">
              {name}
              {active(path) && <motion.span layoutId="nav-line" className="absolute inset-x-1.5 bottom-1.5 h-[3px] rounded-full bg-sun-400" />}
            </Link>
          ))}
          <SiteSearch />
          <NavLink to="/verify" className="btn-primary ml-2 !px-3.5"><BadgeCheck className="h-4 w-4" /><span>Verify<span className="hidden min-[1400px]:inline"> certificate</span></span></NavLink>
        </div>
        <div className="flex xl:hidden"><SiteSearch />
        <button className="icon-btn" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button></div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} transition={{ duration: 0.22 }} className="overflow-hidden border-t border-gray-200 bg-white xl:hidden">
            <div className="max-h-[calc(100dvh-5rem)] overflow-y-auto p-3">
              {[...NAV, ['Join Us', '/join'], ['Verify certificate', '/verify']].map(([name, path]) => (
                <Link key={path} to={path} aria-current={active(path) ? 'page' : undefined} className="block rounded-lg px-4 py-3 font-semibold text-gray-800 aria-[current=page]:bg-primary-600 aria-[current=page]:text-white">{name}</Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}

const MAP = 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3650.347755080296!2d90.42482!3d23.773206!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3755c7715a40c603%3A0xec01cd75f33139f5!2sBRAC%20University!5e0!3m2!1sen!2sbd!4v1704089000000!5m2!1sen!2sbd';
export const CampusMap = ({ className }) => (
  <LazyFrame src={MAP} title="BRAC University location" allowFullScreen referrerPolicy="no-referrer-when-downgrade" className={className} />
);

function Footer() {
  const { settings } = useData();
  const link = 'inline-block py-1 text-primary-100 hover:text-sun-400';
  return (
    <footer className="border-t-4 border-sun-400 bg-primary-950 text-primary-100">
      <div className="shell grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1.3fr_1.3fr]">
        <div>
          <img src={settings.logo} alt="" className="h-20 w-20 rounded-xl object-cover" />
          <p className="mt-4 font-heading font-semibold leading-snug text-white">Sustainable Energy &amp;<br />Smart Grid Research Group</p>
        </div>
        <div>
          <h2 className="mb-3 text-base font-semibold text-white">Quick Links</h2>
          <ul className="text-sm">
            <li><a className={link} href="https://www.bracu.ac.bd" target="_blank" rel="noopener noreferrer">BRAC University ↗</a></li>
            <li><a className={link} href="https://engineering.bracu.ac.bd/" target="_blank" rel="noopener noreferrer">BSRM School of Engineering ↗</a></li>
            <li><Link className={link} to="/join">Join Us</Link></li>
            <li><Link className={link} to="/gallery">Photo Gallery</Link></li>
            <li><Link className={link} to="/verify">Verify a certificate</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-3 text-base font-semibold text-white">Find Us</h2>
          <ul className="space-y-3 text-sm">
            <li className="flex gap-3"><Mail className="h-5 w-5 shrink-0 text-sun-400" /><a className="hover:text-sun-400" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></li>
            <li className="flex gap-3"><Clock className="h-5 w-5 shrink-0 text-sun-400" />Sunday - Thursday: 9:00 AM - 5:00 PM</li>
            <li className="flex gap-3"><MapPin className="h-5 w-5 shrink-0 text-sun-400" /><span>BRAC University<br />Kha 224 Bir Uttam Rafiqul Islam Ave,<br />Merul Badda, Dhaka-1212, Bangladesh</span></li>
          </ul>
        </div>
        <CampusMap className="h-44 w-full rounded-xl border-0 bg-primary-900" />
      </div>
      <div className="border-t border-white/10">
        <div className="shell flex flex-wrap items-center justify-between gap-3 py-5 text-sm">
          <p>© {new Date().getFullYear()} Sustainable Energy and Smart Grid Research. All rights reserved.</p>
          <button className="inline-flex min-h-[44px] items-center gap-2 hover:text-sun-400" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>Back to Top<ArrowUp className="h-4 w-4" /></button>
        </div>
      </div>
    </footer>
  );
}

export default function Layout() {
  return (<><Navbar /><main className="relative min-h-screen"><Backdrop /><Outlet /></main><Footer /></>);
}
