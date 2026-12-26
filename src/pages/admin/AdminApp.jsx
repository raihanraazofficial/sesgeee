import React, { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Award, BadgeCheck, BookOpen, Briefcase, Calendar, ExternalLink, FileText, FolderOpen, GalleryHorizontal, Images, LayoutDashboard, LogOut, Menu, Microscope, Settings, Users, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import usePageTitle from '@/lib/usePageTitle';
import Dashboard from './Dashboard';
import AdminSettings from './AdminSettings';
import AdminCertificates from './AdminCertificates';
import { AdminAchievements, AdminGallery, AdminNews, AdminNotes, AdminPeople, AdminPositions, AdminProjects, AdminPublications, AdminResearchAreas, AdminSlides } from './collections';

const SECTIONS = [
  ['people', 'People', Users, 'people'], ['publications', 'Publications', FileText, 'publications'], ['projects', 'Projects', FolderOpen, 'projects'],
  ['achievements', 'Achievements', Award, 'achievements'], ['news', 'News & Events', Calendar, 'news'], ['notes', 'Student Notes', BookOpen, 'notes'],
  ['certificates', 'Certificates', BadgeCheck, 'certificates'], ['research', 'Research Areas', Microscope, 'researchAreas'],
  ['positions', 'Open Positions', Briefcase, 'positions'], ['slides', 'Home Slides', GalleryHorizontal, 'homeSlides'], ['gallery', 'Photo Gallery', Images, 'photoGallery'],
];

export default function AdminApp() {
  usePageTitle('Admin', { hidden: true });
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  const link = 'flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-semibold text-primary-100 hover:bg-white/10 aria-[current=page]:bg-sun-400 aria-[current=page]:text-primary-950';
  return (
    <div className="min-h-screen bg-gray-50 lg:pl-64">
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between bg-primary-800 px-4 text-white lg:hidden">
        <span className="font-heading font-bold">SESG Admin</span>
        <button className="grid h-11 w-11 place-items-center" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      </header>
      <aside className={`${open ? 'flex' : 'hidden'} fixed inset-x-0 bottom-0 top-16 z-40 flex-col overflow-y-auto bg-primary-800 p-4 lg:inset-x-auto lg:left-0 lg:top-0 lg:flex lg:w-64`}>
        <div className="mb-6 hidden items-center gap-3 px-2 text-white lg:flex"><img src="/logo.jpg" alt="" className="h-10 w-10 rounded-lg object-cover" /><span className="font-heading font-bold">SESG Admin</span></div>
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
          <Route path="positions" element={<AdminPositions />} />
          <Route path="slides" element={<AdminSlides />} />
          <Route path="gallery" element={<AdminGallery />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
        </Routes>
      </main>
    </div>
  );
}
