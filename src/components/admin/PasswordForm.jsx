import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '@/contexts/AuthContext';

const MIN = 12;

/** Replaces a password, using the current one. `fixedEmail` is set when somebody is already signed in. */
export default function PasswordForm({ fixedEmail, startEmail = '', onDone }) {
  const { changePassword } = useAuth();
  const [form, setForm] = useState({ email: fixedEmail || startEmail, current: '', next: '', repeat: '' });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const bind = (name) => ({ id: `password-${name}`, required: true, className: 'field', value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) });
  const type = show ? 'text' : 'password';

  const submit = async (e) => {
    e.preventDefault();
    if (form.next.length < MIN) { setError(`Use at least ${MIN} characters for the new password.`); return; }
    if (form.next !== form.repeat) { setError('The two new passwords are not the same.'); return; }
    if (form.next === form.current) { setError('The new password must be different from the current one.'); return; }
    setBusy(true); setError('');
    const result = await changePassword(form.email, form.current, form.next);
    setBusy(false);
    if (!result.success) { setError(result.error); return; }
    toast.success('Password changed');
    setForm({ ...form, current: '', next: '', repeat: '' });
    onDone?.();
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      {!fixedEmail && <div><label className="label" htmlFor="password-email">Email</label><input type="email" autoComplete="username" {...bind('email')} /></div>}
      <div><label className="label" htmlFor="password-current">Current password</label><input type={type} autoComplete="current-password" {...bind('current')} /></div>
      <div><label className="label" htmlFor="password-next">New password</label><input type={type} autoComplete="new-password" {...bind('next')} /><p className="mt-1.5 text-sm text-gray-600">At least {MIN} characters. Three or four unrelated words work well.</p></div>
      <div><label className="label" htmlFor="password-repeat">New password again</label><input type={type} autoComplete="new-password" {...bind('repeat')} /></div>
      <button type="button" className="text-link min-h-[40px] text-sm" onClick={() => setShow(!show)}>{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}{show ? 'Hide passwords' : 'Show passwords'}</button>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <button className="btn-primary w-full" disabled={busy}><KeyRound className="h-4 w-4" />{busy ? 'Changing...' : 'Change password'}</button>
    </form>
  );
}
