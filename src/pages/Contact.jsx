import React, { useState } from 'react';
import { Clock, Copy, GraduationCap, Handshake, Mail, MapPin, MessageCircle, Send } from 'lucide-react';
import { toast } from 'react-toastify';
import { useData } from '@/contexts/DataContext';
import { CampusMap } from '@/components/Layout';
import { HexBand } from '@/components/Hexagons';
import { PageHeader, Reveal, SectionTitle } from '@/components/common';
import { CONTACT_EMAIL } from '@/lib/utils';

const INFO = [
  [Clock, 'Office Hours', 'Sunday - Thursday: 9:00 AM - 5:00 PM'],
  [MapPin, 'Address', 'BRAC University, Kha 224 Bir Uttam Rafiqul Islam Ave, Merul Badda, Dhaka-1212, Bangladesh', 'https://www.google.com/maps/place/BRAC+University/@23.773206,90.42482,17z/'],
];
const HEX = { clipPath: 'polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)' };
const REASONS = [[Handshake, 'Collaborations'], [GraduationCap, 'Research opportunities'], [MessageCircle, 'General inquiries']];

const Detail = ({ Icon, title, children }) => (
  <li className="group relative isolate overflow-hidden rounded-3xl bg-white p-5 shadow-lift sm:p-7">
    <span aria-hidden="true" className="absolute -right-12 -top-14 -z-10 aspect-[1.14] w-40 bg-primary-50 transition-transform duration-700 group-hover:scale-125" style={HEX} />
    <div className="flex gap-4 md:block">
      <span className="grid h-[3.3rem] w-[3.8rem] shrink-0 place-items-center bg-primary-950 text-sun-400" style={HEX}><Icon className="h-6 w-6" aria-hidden="true" /></span>
      <div className="min-w-0 md:mt-5"><h2 className="text-lg font-bold">{title}</h2><div className="mt-1.5 break-words leading-relaxed text-gray-600">{children}</div></div>
    </div>
  </li>
);

export default function Contact() {
  const { settings } = useData();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [opened, setOpened] = useState(false);
  const bind = (name) => ({ id: name, name, required: true, className: 'field', value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) });
  const body = `${form.message}\n\n${form.name}\n${form.email}`;

  const submit = (e) => {
    e.preventDefault();
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(form.subject)}&body=${encodeURIComponent(body)}`;
    setOpened(true);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`To: ${CONTACT_EMAIL}\nSubject: ${form.subject}\n\n${body}`);
      toast.success('Message copied');
    } catch { toast.error('Copying was blocked by the browser. Select the text and copy it instead.'); }
  };

  return (
    <>
      <PageHeader title="Contact Us" model="contact" />
      <section aria-label="Contact details" className="shell relative z-10 -mt-12">
        <ul className="enter grid gap-4 md:grid-cols-3 md:gap-5">
          <Detail Icon={Mail} title="Email">
            <ul className="space-y-3">{settings.contact_emails.map((line) => { const [name, email] = line.split(';').map((t) => t.trim()); return <li key={line}><span className="block text-sm">{name}</span><a className="font-semibold text-primary-700 underline-offset-4 hover:underline" href={`mailto:${email}`}>{email}</a></li>; })}</ul>
          </Detail>
          {INFO.map(([Icon, title, text, href]) => (
            <Detail key={title} Icon={Icon} title={title}>{href ? <a className="underline-offset-4 hover:text-primary-600 hover:underline" href={href} target="_blank" rel="noopener noreferrer">{text}</a> : text}</Detail>
          ))}
        </ul>
      </section>
      <HexBand as="section"><div className="shell py-16 lg:py-20">
        <Reveal className="grid overflow-hidden rounded-3xl bg-white shadow-lift lg:grid-cols-[1fr_1.35fr]">
          <div className="relative isolate overflow-hidden bg-primary-950 p-7 text-primary-100 sm:p-10">
            <span aria-hidden="true" className="absolute -bottom-20 -left-20 -z-10 aspect-[1.14] w-72 bg-primary-600/40" style={HEX} /><span aria-hidden="true" className="absolute bottom-24 left-40 -z-10 aspect-[1.14] w-28 bg-sun-400/15" style={HEX} />
            <h2 className="text-3xl font-bold text-white sm:text-4xl">Get In Touch</h2>
            <p className="mt-5 text-lg leading-relaxed">We're always interested in connecting with researchers, students, industry partners, and anyone passionate about sustainable energy and smart grid technologies.</p>
            <p className="mt-8 font-semibold text-white">Reach out to us for</p>
            <ul className="mt-4 space-y-4">{REASONS.map(([Icon, text]) => <li key={text} className="flex items-center gap-4 font-medium text-white"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/10 text-sun-400"><Icon className="h-5 w-5" aria-hidden="true" /></span>{text}</li>)}</ul>
          </div>
          <div className="p-6 sm:p-10">
            <h2 className="mb-6 text-2xl font-bold sm:text-3xl">Send us a Message</h2>
            <form onSubmit={submit} className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div><label className="label" htmlFor="name">Full Name</label><input {...bind('name')} autoComplete="name" /></div>
                <div><label className="label" htmlFor="email">Email Address</label><input type="email" {...bind('email')} autoComplete="email" /></div>
              </div>
              <div><label className="label" htmlFor="subject">Subject</label><input {...bind('subject')} /></div>
              <div><label className="label" htmlFor="message">Message</label><textarea rows="6" {...bind('message')} /></div>
              <button className="btn-primary w-full"><Send className="h-4 w-4" />Open in my email app</button>
            </form>
            {opened ? (
              <div role="status" className="mt-5 rounded-xl bg-sun-50 p-4 text-sm text-sun-800">
                <p>Press send in your email app to finish. If nothing opened, copy the message and email it to {CONTACT_EMAIL}.</p>
                <button className="mt-2 inline-flex min-h-[40px] items-center gap-2 font-semibold underline" onClick={copy}><Copy className="h-4 w-4" />Copy message</button>
              </div>
            ) : <p className="mt-5 text-sm text-gray-600">We typically respond within 24-48 hours during business days.</p>}
          </div>
        </Reveal>
      </div></HexBand>
      <HexBand as="section" flip className="bg-primary-100"><div className="shell py-20">
        <SectionTitle icon={MapPin}>Visit Our Location</SectionTitle>
        <p className="-mt-4 mb-7 text-lg text-gray-700">Located at BRAC University, one of Bangladesh's leading private universities</p>
        <CampusMap className="h-[26rem] w-full rounded-3xl shadow-card" />
      </div></HexBand>
    </>
  );
}
