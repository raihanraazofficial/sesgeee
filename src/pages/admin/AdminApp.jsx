import React, { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Award, BadgeCheck, BookOpen, Calendar, ExternalLink, FileText, FolderOpen, GalleryHorizontal, Images, LayoutDashboard, LogOut, Microscope, Settings, Users } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import usePageTitle from '@/lib/usePageTitle';
import Dashboard from './Dashboard';
import AdminSettings from './AdminSettings';
import AdminCertificates from './AdminCertificates';
import { AdminAchievements, AdminGallery, AdminNews, AdminNotes, AdminPeople, AdminProjects, AdminPublications, AdminResearchAreas, AdminSlides } from './collections';

const SECTIONS = [
  ['people', 'People', Users, 'people'], ['publications', 'Publications', FileText, 'publications'], ['projects', 'Projects', FolderOpen, 'projects'],
  ['achievements', 'Achievements', Award, 'achievements'], ['news', 'News & Events', Calendar, 'news'], ['notes', 'Student Notes', BookOpen, 'notes'],
  ['certificates', 'Certificates', BadgeCheck, 'certificates'], ['research', 'Research Areas', Microscope, 'researchAreas'],
  ['slides', 'Home Slides', GalleryHorizontal, 'homeSlides'], ['gallery', 'Photo Gallery', Images, 'photoGallery'],
];

const MENU = [['dashboard', 'Dashboard', LayoutDashboard], ...SECTIONS, ['settings', 'Settings', Settings]];
const HEX = { clipPath: 'polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)' };

/** Full-screen menu for phones and tablets, in the style of the public site's menu. */
const PhoneMenu = ({ email, onLogout }) => (
  <motion.div id="admin-menu" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="fixed inset-x-0 bottom-0 top-[4.5rem] z-40 overflow-y-auto overflow-x-hidden bg-primary-950 text-white lg:hidden">
    <span aria-hidden="true" className="absolute -right-20 -top-16 h-64 w-[18rem] bg-primary-600/30" style={HEX} /><span aria-hidden="true" className="absolute -left-24 bottom-10 h-60 w-[17rem] bg-primary-600/20" style={HEX} />
    <div className="relative mx-auto flex min-h-full max-w-2xl flex-col p-4 pb-6 sm:p-6">
      <nav aria-label="Admin">
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3" style={{ perspective: 900 }}>
          {MENU.map(([path, name, Icon], i) => (
            <li key={path} className="menu-tile" style={{ '--i': i }}>
              <NavLink to={`/admin/${path}`} className="group flex h-full min-h-[82px] flex-col justify-between gap-2 rounded-2xl bg-white/[0.07] p-3.5 transition-colors active:bg-white/20 aria-[current=page]:bg-sun-400 aria-[current=page]:text-primary-950 sm:min-h-[104px] sm:p-4">
                <Icon className="h-[1.4rem] w-[1.4rem] text-sun-400 group-aria-[current=page]:text-primary-950" aria-hidden="true" /><span className="font-heading text-[0.95rem] font-semibold leading-tight sm:text-lg">{name}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="menu-tile mt-auto pt-5" style={{ '--i': MENU.length }}>
        <p className="mb-2.5 truncate text-sm text-primary-200">Signed in as <span className="font-semibold text-white">{email}</span></p>
        <div className="grid grid-cols-2 gap-2.5">
          <a href="/" target="_blank" rel="noopener noreferrer" className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-primary-600 px-3 font-semibold active:bg-primary-700"><ExternalLink className="h-5 w-5 text-sun-400" />View website</a>
          <button type="button" onClick={onLogout} className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border border-white/25 px-3 font-semibold active:bg-white/10"><LogOut className="h-5 w-5" />Logout</button>
        </div>
      </div>
    </div>
  </motion.div>
);

export default function AdminApp() {
  usePageTitle('Admin', { hidden: true });
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    const wide = window.matchMedia('(min-width: 1024px)');
    const onWide = () => wide.matches && setOpen(false);
    document.documentElement.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    wide.addEventListener('change', onWide);
    return () => { document.documentElement.style.overflow = ''; window.removeEventListener('keydown', onKey); wide.removeEventListener('change', onWide); };
  }, [open]);
  const [, here] = MENU.find(([path]) => pathname.startsWith(`/admin/${path}`)) || MENU[0];
  const link = 'flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-semibold text-primary-100 hover:bg-white/10 aria-[current=page]:bg-sun-400 aria-[current=page]:text-primary-950';
  return (
    <div className="min-h-screen bg-gray-50 lg:pl-64">
      <header className="sticky top-0 z-50 flex h-[4.5rem] items-center gap-3 border-b-2 border-sun-400 bg-primary-950 px-4 text-white lg:hidden">
        <Link to="/admin/dashboard" aria-label="Dashboard" className="shrink-0"><img src="/sesg-mark-transparent.svg" alt="" className="h-12 w-12" /></Link>
        <div className="min-w-0 flex-1"><p className="text-xs font-semibold text-primary-200">SESG Admin</p><p className="truncate font-heading text-lg font-bold leading-tight">{open ? 'Menu' : here}</p></div>
        <button type="button" className="menu-button shrink-0" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="admin-menu" onClick={() => setOpen(!open)}><span /><span /><span /></button>
      </header>
      <AnimatePresence>{open && <PhoneMenu email={user.email} onLogout={logout} />}</AnimatePresence>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col overflow-y-auto bg-primary-800 p-4 lg:flex">
        <div className="mb-6 flex items-center gap-3 px-2 text-white"><img src="/sesg-mark-transparent.svg" alt="" className="h-10 w-10" /><span className="font-heading font-bold">SESG Admin</span></div>
        <nav aria-label="Admin" className="space-y-1">
          <NavLink to="/admin/dashboard" className={link}><LayoutDashboard className="h-5 w-5" />Dashboard</NavLink>
          {SECTIONS.map(([path, name, Icon]) => <NavLink key={path} to={`/admin/${path}`} className={link}><Icon className="h-5 w-5" />{name}</NavLink>)}
          <NavLink to="/admin/settings" className={link}><Settings className="h-5 w-5" />Settings</NavLink>
        </nav>
        <div className="mt-auto space-y-1 pt-6">
          <p className="truncate px-3 text-sm text-primary-200" title={user.email}>{user.email}</p>
          <a href="/" target="_blank" rel="noopener noreferrer" className={link}><ExternalLink className="h-5 w-5" />View website</a>
          <button className={`${link} w-full`} onClick={logout}><LogOut className="h-5 w-5" />Logout</button>
        </div>
      </aside>
      <main className="mx-auto max-w-[88rem] p-4 sm:p-8">
        <Routes>
          <Route path="dashboard" element={<Dashboard sections={SECTIONS} />} />
          <Route path="people" element={<AdminPeople />} />
          <Route path="publications" element={<AdminPublications />} />
          <Route path="projects" element={<AdminProjects />} />
          <Route path="achievements" element={<AdminAchievements />} />
          <Route path="news" element={<AdminNews />} />
          <Route path="notes" element={<AdminNotes />} />
          <Route path="certificates" element={<AdminCertificates />} />
          <Route path="research" element={<AdminResearchAreas />} />
          <Route path="slides" element={<AdminSlides />} />
          <Route path="gallery" element={<AdminGallery />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
        </Routes>
      </main>
    </div>
  );
}
