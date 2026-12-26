import React, { useEffect, useState } from 'react';
import { BadgeCheck, CalendarDays, CalendarRange, DatabaseBackup, Download, ExternalLink, Mail, Settings, UserRound } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '@/contexts/AuthContext';
import { SelectField } from '@/components/ui/select';
import { useData } from '@/contexts/DataContext';
import { download } from '@/lib/utils';
import PasswordForm from '@/components/admin/PasswordForm';
import PageBanner from '@/components/admin/PageBanner';
import { projectDate } from '../Projects';

const SAMPLE = { status: 'completed', start_date: '2024-01-15T00:00:00.000Z', end_date: '2024-12-20T00:00:00.000Z' };
const Section = ({ title, Icon, children }) => <section className="space-y-4 rounded-3xl bg-white p-6 shadow-card sm:p-8"><h2 className="flex items-center gap-3 text-xl font-bold"><span className="grid h-11 w-11 place-items-center rounded-xl bg-primary-600 text-sun-400"><Icon className="h-5 w-5" /></span>{title}</h2>{children}</section>;

export default function AdminSettings() {
  const { settings, saveSettings, exportAll } = useData();
  const { user } = useAuth();
  const [calendar, setCalendar] = useState('');
  const [display, setDisplay] = useState({});
  const [issuers, setIssuers] = useState('');
  const [instructors, setInstructors] = useState('');
  const [contacts, setContacts] = useState('');
  const [busy, setBusy] = useState('');
  useEffect(() => {
    setCalendar(settings.google_calendar_url || '');
    setContacts(settings.contact_emails.join('\n'));
    setInstructors(settings.certificate_instructors);
    setIssuers(settings.certificate_issuers.join('\n'));
    setDisplay({ project_date_display: settings.project_date_display, project_date_format: settings.project_date_format });
  }, [settings]);

  const run = (name, action, done) => async (e) => {
    e?.preventDefault();
    setBusy(name);
    try { await action(); toast.success(done); } catch (error) { toast.error(error.message || 'That did not work. Please try again.'); } finally { setBusy(''); }
  };
  // Google offers a whole <iframe> tag, so accept that as well as the bare link.
  const calendarUrl = (calendar.match(/src="([^"]+)"/)?.[1] || calendar).replace(/&amp;/g, '&').trim();
  const calendarOk = /^https:\/\/calendar\.google\.com\/calendar\/(u\/\d+\/)?embed\?/.test(calendarUrl);

  const contactLines = contacts.split('\n').map((l) => l.trim()).filter(Boolean);
  const contactsOk = contactLines.length > 0 && contactLines.every((l) => /^[^;]+;\s*[^\s;@]+@[^\s;@]+\.[^\s;@]+$/.test(l));
  const issuerLines = issuers.split('\n').map((l) => l.trim()).filter(Boolean);

  return (
    <div className="space-y-7">
      <PageBanner Icon={Settings} title="Settings" detail="Calendar, project dates, contact, certificates, backup and your account" />
      <div className="grid items-start gap-6 xl:grid-cols-2">
      <Section title="Events calendar" Icon={CalendarDays}>
        <form className="space-y-4" onSubmit={run('calendar', () => saveSettings({ google_calendar_url: calendarUrl }), 'Calendar saved')}>
          <label className="block"><span className="label">Google Calendar embed link</span><input className="field" value={calendar} onChange={(e) => setCalendar(e.target.value)} />
            <span className="mt-1.5 block text-sm text-gray-600">In Google Calendar: Settings, choose the calendar, Integrate calendar, then copy the embed code.</span></label>
          {calendar && !calendarOk && <p role="alert" className="text-sm text-red-700">This is not a Google Calendar embed link.</p>}
          <div className="flex flex-wrap gap-2"><button className="btn-primary" disabled={!calendarOk || busy === 'calendar'}>Save calendar</button>{calendarOk && <a className="btn-secondary" href={calendarUrl} target="_blank" rel="noopener noreferrer">Test it<ExternalLink className="h-4 w-4" /></a>}</div>
        </form>
      </Section>
      <Section title="Project dates" Icon={CalendarRange}>
        <form className="space-y-4" onSubmit={run('dates', () => saveSettings(display), 'Project dates saved')}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="date-show">Show</label><SelectField id="date-show" value={display.project_date_display} onChange={(v) => setDisplay({ ...display, project_date_display: v })} options={[['dateRange', 'Start and end date'], ['year', 'Year only']]} /></div>
            {display.project_date_display !== 'year' && <div><label className="label" htmlFor="date-format">Date format</label><SelectField id="date-format" value={display.project_date_format} onChange={(v) => setDisplay({ ...display, project_date_format: v })} options={[['monthYear', 'Month and year'], ['fullDate', 'Full date'], ['shortDate', 'Short date']]} /></div>}
          </div>
          <p className="text-sm">Example: <strong>{projectDate(SAMPLE, display)}</strong></p>
          <button className="btn-primary" disabled={busy === 'dates'}>Save project dates</button>
        </form>
      </Section>
      <Section title="Contact page" Icon={Mail}>
        <form className="space-y-4" onSubmit={run('contacts', () => saveSettings({ contact_emails: contactLines }), 'Contact emails saved')}>
          <label className="block"><span className="label">Emails shown on the Contact page</span><textarea rows={3} className="field" value={contacts} onChange={(e) => setContacts(e.target.value)} />
            <span className="mt-1.5 block text-sm text-gray-600">One person per line: name, a semicolon, then the email address.</span></label>
          {contacts && !contactsOk && <p role="alert" className="text-sm text-red-700">Each line needs a name, a semicolon and an email address.</p>}
          <button className="btn-primary" disabled={!contactsOk || busy === 'contacts'}>Save contact emails</button>
        </form>
      </Section>
      <Section title="Certificates" Icon={BadgeCheck}>
        <form className="space-y-4" onSubmit={run('issuers', () => saveSettings({ certificate_issuers: issuerLines, certificate_instructors: instructors.trim() }), 'Certificate details saved')}>
          <label className="block"><span className="label">Usual instructors</span><textarea rows={4} className="field" value={instructors} onChange={(e) => setInstructors(e.target.value)} />
            <span className="mt-1.5 block text-sm text-gray-600">Written as Name (Designation) and Name (Designation). A course can still have its own.</span></label>
          <label className="block"><span className="label">Issued by</span><textarea rows={4} className="field" value={issuers} onChange={(e) => setIssuers(e.target.value)} />
            <span className="mt-1.5 block text-sm text-gray-600">One person per line: name, a semicolon, then designation. Changes apply to certificates added from now on. Older ones keep the names they were issued with.</span></label>
          <button className="btn-primary" disabled={!issuerLines.length || busy === 'issuers'}>Save certificate details</button>
        </form>
      </Section>
      <Section title="Backup" Icon={DatabaseBackup}>
        <p>Download everything in the database as one file. Do this before large changes.</p>
        <button className="btn-secondary" disabled={busy === 'backup'} onClick={run('backup', async () => download(`backup-sesg-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(await exportAll(), null, 1), 'application/json'), 'Backup downloaded')}><Download className="h-4 w-4" />{busy === 'backup' ? 'Collecting...' : 'Download backup'}</button>
      </Section>
      <Section title="Your account" Icon={UserRound}>
        <p>Signed in as <strong className="break-all">{user.email}</strong></p>
        <PasswordForm key={user.uid} fixedEmail={user.email} />
      </Section>
      </div>
    </div>
  );
}
