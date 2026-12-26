import React, { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { toast } from 'react-toastify';
import Backdrop from '@/components/three/Backdrop';
import { useScene } from '@/components/three/view';
import { CardContainer } from '@/components/ui/3d-card';
import PasswordForm from '@/components/admin/PasswordForm';
import { useAuth } from '@/contexts/AuthContext';
import usePageTitle from '@/lib/usePageTitle';

export default function AdminLogin() {
  usePageTitle('Admin sign in', { hidden: true });
  const { isAuthenticated, login, resetPassword } = useAuth();
  const from = useLocation().state?.from || '/admin/dashboard';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [changing, setChanging] = useState(false);
  useScene({ kind: 'model', model: 'login', full: true, height: 'h-full' }, []);
  if (isAuthenticated) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (!email.includes('@')) { setError('Sign in with the email address of your admin account. The old "admin" username no longer works because its password was public.'); return; }
    setBusy(true); setError('');
    const result = await login(email, password);
    if (!result.success) setError(result.error);
    setBusy(false);
  };
  const reset = async () => {
    if (!email.trim()) { setError('Enter your email address first, then choose "Forgot password".'); return; }
    const result = await resetPassword(email);
    if (result.success) toast.success('If that account exists, a reset link is on its way.'); else setError(result.error);
  };
  return (
    <div className="relative min-h-screen bg-primary-950">
      <Backdrop />
      <div className="pointer-events-none relative z-10 mx-auto flex min-h-screen max-w-7xl items-start px-4 py-10 sm:items-center sm:px-8 lg:px-16">
      <CardContainer strength={5} containerClassName="pointer-events-auto mx-auto w-full max-w-md lg:mx-0">
      <div className="enter w-full rounded-3xl bg-white p-6 shadow-lift sm:p-9">
        <img src="/logo.jpg" alt="" className="mb-5 h-16 w-16 rounded-xl object-cover" />
        <h1 className="text-3xl font-bold">Admin Portal</h1>
        <p className="mb-7 mt-1 text-gray-600">Sustainable Energy &amp; Smart Grid Research</p>
        {changing ? (
          <><PasswordForm startEmail={email} /><button className="text-link mt-4 py-2 text-sm" onClick={() => setChanging(false)}>Back to sign in</button></>
        ) : (
          <>
        <form onSubmit={submit} className="space-y-5">
          <div><label className="label" htmlFor="email">Email</label><input id="email" type="text" inputMode="email" required autoComplete="username" className="field" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <div className="relative"><input id="password" type={show ? 'text' : 'password'} required autoComplete="current-password" className="field !pr-12" value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" className="icon-btn absolute right-0.5 top-0.5" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}>{show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button></div>
          </div>
          {error && <p role="alert" className="break-words rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          <button className="hero-btn btn-primary relative w-full overflow-hidden" disabled={busy}><LogIn className="h-4 w-4" />{busy ? 'Signing in...' : 'Sign In'}</button>
        </form>
        <div className="mt-5 flex flex-wrap justify-between gap-x-5 text-sm"><button className="text-link py-2" onClick={() => { setChanging(true); setError(''); }}>Set a new password</button><button className="text-link py-2" onClick={reset}>Forgot password</button><Link to="/" className="text-link py-2">Back to website</Link></div>
          </>
        )}
      </div>
      </CardContainer>
      </div>
    </div>
  );
}
