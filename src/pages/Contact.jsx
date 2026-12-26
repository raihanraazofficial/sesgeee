import React, { useState } from 'react';
import { Clock, Copy, Mail, MapPin, Send } from 'lucide-react';
import { toast } from 'react-toastify';
import { CampusMap } from '@/components/Layout';
import { PageHeader, Reveal } from '@/components/common';
import { CONTACT_EMAIL } from '@/lib/utils';

const INFO = [
  [Mail, 'Email', CONTACT_EMAIL, `mailto:${CONTACT_EMAIL}`],
  [Clock, 'Office Hours', 'Sunday - Thursday: 9:00 AM - 5:00 PM'],
  [MapPin, 'Address', 'BRAC University, Kha 224 Bir Uttam Rafiqul Islam Ave, Merul Badda, Dhaka-1212, Bangladesh', 'https://www.google.com/maps/place/BRAC+University/@23.773206,90.42482,17z/'],
];

export default function Contact() {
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
      <section className="shell grid gap-12 py-16 lg:grid-cols-2">
        <Reveal>
          <h2 className="text-3xl font-bold">Get In Touch</h2>
          <p className="mt-4 text-lg leading-relaxed text-gray-600">We're always interested in connecting with researchers, students, industry partners, and anyone passionate about sustainable energy and smart grid technologies. Reach out to us for collaborations, research opportunities, or general inquiries.</p>
          <ul className="mt-8">
            {INFO.map(([Icon, title, text, href]) => (
              <li key={title} className="flex gap-4 border-t border-gray-200 py-5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary-600 text-sun-400"><Icon className="h-5 w-5" /></span>
                <div><h3 className="text-base font-semibold">{title}</h3><p>{href ? <a className="hover:text-primary-600 hover:underline" href={href} {...(href.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' })}>{text}</a> : text}</p></div>
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={0.1} className="card p-6 sm:p-8">
          <h2 className="mb-6 text-2xl font-bold">Send us a Message</h2>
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
        </Reveal>
        <div className="lg:col-span-2">
          <h2 className="text-2xl font-bold">Visit Our Location</h2>
          <p className="mb-5 mt-2 text-gray-600">Located at BRAC University, one of Bangladesh's leading private universities</p>
          <CampusMap className="h-80 w-full rounded-2xl border border-gray-200" />
        </div>
      </section>
    </>
  );
}
