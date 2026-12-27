import React, { useEffect, useState } from 'react';
import Hexagons from '@/components/Hexagons';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ArrowUp, Award, BadgeCheck, CalendarDays, Clock, FileText, FolderOpen, House, Mail, MapPin, Microscope, Users } from 'lucide-react';
import { LazyFrame } from './common';
import Backdrop from './three/Backdrop';
import SiteSearch from './SiteSearch';
import { useData } from '@/contexts/DataContext';
import { CONTACT_EMAIL } from '@/lib/utils';

const NAV = [
  ['Home', '/', House], ['People', '/people', Users], ['Research', '/research', Microscope], ['Publications', '/publications', FileText],
  ['Projects', '/projects', FolderOpen], ['Achievements', '/achievements', Award], ['News & Events', '/news', CalendarDays], ['Contact', '/contact', Mail],
];
const HEX = { clipPath: 'polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)' };
/** Full-screen menu for phones and tablets. */
const PhoneMenu = ({ active }) => (
  <motion.div id="phone-menu" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="fixed inset-x-0 bottom-0 top-20 overflow-y-auto bg-primary-950 text-white xl:hidden">
    <span aria-hidden="true" className="absolute -right-20 -top-16 h-64 w-[18rem] bg-primary-600/30" style={HEX} /><span aria-hidden="true" className="absolute -left-24 bottom-10 h-60 w-[17rem] bg-primary-600/20" style={HEX} />
    <div className="relative mx-auto flex min-h-full max-w-xl flex-col p-4 pb-8 sm:p-6">
      <ul className="grid grid-cols-2 gap-3" style={{ perspective: 900 }}>
        {NAV.map(([name, path, Icon], i) => (
          <li key={path} className="menu-tile" style={{ '--i': i }}>
            <Link to={path} aria-current={active(path) ? 'page' : undefined} className="group flex h-full min-h-[104px] flex-col justify-between rounded-2xl bg-white/[0.07] p-4 transition-colors active:bg-white/20 aria-[current=page]:bg-sun-400 aria-[current=page]:text-primary-950">
              <Icon className="h-6 w-6 text-sun-400 group-aria-[current=page]:text-primary-950" aria-hidden="true" /><span className="font-heading text-lg font-semibold leading-tight">{name}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link to="/verify" className="menu-tile mt-3 flex min-h-[60px] items-center gap-3 rounded-2xl bg-primary-600 px-5 text-lg font-semibold" style={{ '--i': NAV.length }}><BadgeCheck className="h-6 w-6 text-sun-400" />Verify certificate<ArrowRight className="ml-auto h-5 w-5" /></Link>
      <div className="menu-tile mt-auto pt-8 text-sm text-primary-200" style={{ '--i': NAV.length + 1 }}><p className="font-semibold text-white">Sustainable Energy &amp; Smart Grid Research Group</p></div>
    </div>
  </motion.div>
);

function Navbar() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const { settings } = useData();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    const wide = window.matchMedia('(min-width: 1280px)');
    const onWide = () => wide.matches && setOpen(false);
    document.documentElement.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    wide.addEventListener('change', onWide);
    return () => { document.documentElement.style.overflow = ''; window.removeEventListener('keydown', onKey); wide.removeEventListener('change', onWide); };
  }, [open]);

  const active = (path) => pathname === path || (path !== '/' && pathname.startsWith(`${path}/`))
    || (path === '/news' && /^\/(upcoming-)?events\//.test(pathname));

  return (
    <nav aria-label="Main" className="fixed inset-x-0 top-0 z-50 border-b border-gray-200 bg-white">
      <div className="mx-auto flex h-20 max-w-[100rem] items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-4 xl:shrink-0 xl:max-[1519px]:gap-3">
          <a href="https://www.bracu.ac.bd" target="_blank" rel="noopener noreferrer"><img src="/bracu-logo.webp" width="183" height="168" alt="BRAC University" className="h-11 w-auto max-w-none sm:h-14 xl:max-[1519px]:h-12" /></a>
          <a href="https://engineering.bracu.ac.bd" target="_blank" rel="noopener noreferrer" className="border-l border-gray-200 pl-2 sm:pl-4 xl:max-[1519px]:pl-3"><img src="/bsrm-logo.png" width="228" height="66" alt="BSRM School of Engineering" className="h-[1.55rem] w-auto max-w-none max-[359px]:h-[1.15rem] sm:h-9 xl:max-[1519px]:h-8" /></a>
          <Link to="/" aria-label="SESG home" className="flex items-center gap-1.5 border-l border-gray-200 pl-2 sm:gap-2 sm:pl-4 xl:max-[1519px]:pl-3">
            <img src={settings.logo} alt="" className="h-11 w-11 max-w-none object-contain sm:h-14 sm:w-14 xl:max-[1519px]:h-12 xl:max-[1519px]:w-12" />
            <span className="font-heading text-[15px] font-bold tracking-tight text-primary-950 max-[379px]:hidden sm:hidden">SESG</span>
            <span className="hidden whitespace-nowrap font-heading text-[11px] font-semibold leading-tight text-primary-950 sm:block 2xl:text-xs">Sustainable Energy &amp;<br />Smart Grid Research Group</span>
          </Link>
        </div>
        <div className="nav-rail relative isolate hidden items-center self-stretch pl-8 text-white xl:flex min-[1520px]:pl-12">
          <span aria-hidden="true" className="nav-edge -left-[7px] bg-sun-400" /><span aria-hidden="true" className="nav-edge left-0 bg-primary-950" />
          {NAV.map(([name, path]) => (
            <Link key={path} to={path} aria-current={active(path) ? 'page' : undefined} className="nav-link relative whitespace-nowrap px-[7px] py-3 text-[13px] font-semibold text-primary-100 transition-colors duration-200 hover:text-white aria-[current=page]:text-sun-400 min-[1520px]:px-2.5 min-[1520px]:text-sm">{name}</Link>
          ))}
          <span className="nav-search ml-1"><SiteSearch /></span>
          <NavLink to="/verify" className="group ml-1.5 inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg bg-primary-600 px-3.5 text-sm font-semibold text-white ring-1 ring-white/20 transition-colors duration-300 hover:bg-sun-400 hover:text-primary-950 aria-[current=page]:bg-sun-400 aria-[current=page]:text-primary-950"><BadgeCheck className="h-4 w-4 transition-transform duration-500 group-hover:rotate-[360deg]" /><span className="text-left xl:max-[1365px]:text-xs xl:max-[1365px]:leading-tight">Verify<br className="hidden xl:max-[1365px]:block" /> certificate</span></NavLink>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 xl:hidden"><SiteSearch />
          <button className="menu-button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="phone-menu" onClick={() => setOpen(!open)}><span /><span /><span /></button></div>
      </div>
      <AnimatePresence>{open && <PhoneMenu active={active} />}</AnimatePresence>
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
    <footer className="later relative isolate overflow-hidden border-t-4 border-sun-400 bg-primary-950 text-primary-100"><Hexagons behind />
      <div className="shell grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1.3fr_1.3fr]">
        <div className="mx-auto w-fit self-start text-center sm:mx-0">
          <img src={settings.logo_on_dark} alt="" className="mx-auto h-28 w-28 object-contain" />
          <p className="mt-4 font-heading font-semibold leading-snug text-white">Sustainable Energy &amp;<br />Smart Grid Research Group</p>
        </div>
        <div>
          <h2 className="mb-3 text-base font-semibold text-white">Quick Links</h2>
          <ul className="text-sm">
            <li><a className={link} href="https://www.bracu.ac.bd" target="_blank" rel="noopener noreferrer">BRAC University ↗</a></li>
            <li><a className={link} href="https://engineering.bracu.ac.bd/" target="_blank" rel="noopener noreferrer">BSRM School of Engineering ↗</a></li>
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
