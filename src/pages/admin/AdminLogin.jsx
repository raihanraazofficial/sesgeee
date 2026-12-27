import React, { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, CircleAlert, Eye, EyeOff, KeyRound, LoaderCircle, LockKeyhole, Mail } from 'lucide-react';
import { toast } from 'react-toastify';
import Backdrop from '@/components/three/Backdrop';
import { useScene } from '@/components/three/view';
import { CardContainer } from '@/components/ui/3d-card';
import PasswordForm from '@/components/admin/PasswordForm';
import { useAuth } from '@/contexts/AuthContext';
import usePageTitle from '@/lib/usePageTitle';

const HEX = { clipPath: 'polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)' };
// The dark top of the card ends in half a hexagon, like the menu bar and the event posters.
const NOTCH = { clipPath: 'polygon(0 0, 100% 0, 100% calc(100% - 26px), 68% calc(100% - 26px), 60% 100%, 40% 100%, 32% calc(100% - 26px), 0 calc(100% - 26px))' };
const RISE = { before: { opacity: 0, y: 18 }, shown: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.2, 0.7, 0.2, 1] } } };
const FIELD = 'field !rounded-xl !py-3 !pl-12 transition-shadow';
const ICON = 'pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500 transition-colors group-focus-within:text-primary-600';

export default function AdminLogin() {
  usePageTitle('Admin sign in', { hidden: true });
  const { isAuthenticated, login, resetPassword } = useAuth();
  const from = useLocation().state?.from || '/admin/dashboard';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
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
      <Link to="/" className="absolute left-4 top-4 z-20 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white/10 px-4 text-sm font-semibold text-white ring-1 ring-white/20 backdrop-blur-sm transition-colors hover:bg-sun-400 hover:text-primary-950 sm:left-8 sm:top-6"><ArrowLeft className="h-4 w-4" />Back to website</Link>
      <div className="pointer-events-none relative z-10 mx-auto flex min-h-screen max-w-7xl items-start px-4 pb-10 pt-20 sm:items-center sm:px-8 lg:px-16">
      <CardContainer strength={4} containerClassName="pointer-events-auto mx-auto w-full max-w-md lg:mx-0">
      <motion.div initial="before" animate="shown" variants={{ before: { opacity: 0, y: 30 }, shown: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.2, 0.7, 0.2, 1], delayChildren: 0.2, staggerChildren: 0.08 } } }} className="w-full overflow-hidden rounded-3xl bg-white shadow-lift">
        <div className="relative">
          <span aria-hidden="true" className="absolute inset-x-0 -bottom-[6px] top-0 bg-sun-400" style={NOTCH} />
          <div className="relative isolate overflow-hidden bg-primary-950 px-6 pb-14 pt-7 text-white sm:px-9" style={NOTCH}>
            <span aria-hidden="true" className="absolute -right-16 -top-20 -z-10 aspect-[1.14] w-56 bg-primary-600/50" style={HEX} /><span aria-hidden="true" className="absolute -bottom-16 -left-12 -z-10 aspect-[1.14] w-40 bg-primary-600/30" style={HEX} />
            <motion.div variants={RISE} className="flex items-center gap-4">
              <img src="/logo192.png" width="192" height="192" alt="" className="h-16 w-16 rounded-2xl ring-1 ring-white/20" />
              <div><h1 className="text-2xl font-bold text-white sm:text-[1.7rem]">Admin Portal</h1><p className="mt-1 text-sm leading-snug text-primary-100">Sustainable Energy &amp;<br />Smart Grid Research Group</p></div>
            </motion.div>
          </div>
          <span aria-hidden="true" className="absolute bottom-[3px] left-1/2 grid h-9 w-[2.6rem] -translate-x-1/2 place-items-center bg-sun-400 text-primary-950" style={HEX}><LockKeyhole className="h-4 w-4" /></span>
        </div>
        <div className="px-6 pb-7 pt-7 sm:px-9 sm:pb-9">
        {changing ? (
          <><PasswordForm startEmail={email} /><button className="text-link mt-4 inline-flex items-center gap-1.5 py-2 text-sm" onClick={() => setChanging(false)}><ArrowLeft className="h-4 w-4" />Back to sign in</button></>
        ) : (
          <>
        <form onSubmit={submit} className="space-y-5">
          <motion.div variants={RISE}><label className="label" htmlFor="email">Email</label>
            <div className="group relative"><Mail className={ICON} aria-hidden="true" /><input id="email" type="text" inputMode="email" required autoComplete="username" placeholder="name@bracu.ac.bd" className={FIELD} value={email} onChange={(e) => setEmail(e.target.value)} /></div></motion.div>
          <motion.div variants={RISE}>
            <div className="flex items-center justify-between"><label className="label" htmlFor="password">Password</label><button type="button" className="text-link -my-2 py-2 text-sm" onClick={reset}>Forgot password?</button></div>
            <div className="group relative"><KeyRound className={ICON} aria-hidden="true" /><input id="password" type={show ? 'text' : 'password'} required autoComplete="current-password" className={`${FIELD} !pr-12`} value={password} onChange={(e) => setPassword(e.target.value)} onKeyUp={(e) => setCaps(Boolean(e.getModifierState?.('CapsLock')))} onBlur={() => setCaps(false)} />
              <button type="button" className="icon-btn absolute right-1 top-1/2 -translate-y-1/2" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}>{show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button></div>
            {caps && <p className="mt-2 text-sm font-medium text-sun-700">Caps Lock is on</p>}
          </motion.div>
          <AnimatePresence initial={false}>{error && <motion.p key={error} role="alert" initial={{ opacity: 0, x: 0 }} animate={{ opacity: 1, x: [0, -8, 7, -4, 0] }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }} className="flex gap-2.5 break-words rounded-xl bg-red-50 p-3.5 text-sm text-red-800"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /><span className="min-w-0">{error}</span></motion.p>}</AnimatePresence>
          <motion.button variants={RISE} className="hero-btn group relative inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 overflow-hidden rounded-xl bg-primary-600 px-5 text-base font-semibold text-white transition-colors hover:bg-primary-800 disabled:opacity-75" disabled={busy}>{busy ? <><LoaderCircle className="h-5 w-5 animate-spin" />Signing in...</> : <>Sign in<ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" /></>}</motion.button>
        </form>
        <motion.p variants={RISE} className="mt-6 border-t border-gray-200 pt-4 text-center text-sm text-gray-600">Want to change it? <button className="text-link py-2" onClick={() => { setChanging(true); setError(''); }}>Set a new password</button></motion.p>
          </>
        )}
        </div>
      </motion.div>
      </CardContainer>
      </div>
    </div>
  );
}
