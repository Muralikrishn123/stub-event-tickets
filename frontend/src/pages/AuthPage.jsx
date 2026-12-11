import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const COPY = {
  login: {
    kicker: 'Welcome back',
    title: 'Sign in',
    button: 'Sign in',
    switchText: 'New here?',
    switchLink: 'Create an account',
    switchTo: '/register',
  },
  register: {
    kicker: 'First time?',
    title: 'Create account',
    button: 'Create account',
    switchText: 'Already have an account?',
    switchLink: 'Sign in',
    switchTo: '/login',
  },
};

export default function AuthPage({ mode }) {
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const copy = COPY[mode];

  if (user) return <Navigate to="/" replace />;

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const body = mode === 'register' ? form : { email: form.email, password: form.password };
      await signIn(mode, body);
      navigate(location.state?.from ?? '/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-paper lg:flex lg:flex-col lg:justify-between">
        <Logo light />
        <div>
          <BigTicket />
          <p className="mt-10 max-w-md text-xl leading-snug text-paper/80">
            Concerts, conferences, matches and plays. Every booking is a ticket you can keep, scan
            and, if plans change, tear up.
          </p>
        </div>
        <p className="font-mono text-xs tracking-[0.25em] text-paper/40 uppercase">Admit one · No re-entry</p>
      </aside>

      <main className="flex items-center justify-center p-6 sm:p-12">
        <form onSubmit={submit} className="fade-up w-full max-w-sm" noValidate>
          <div className="mb-10 lg:hidden">
            <Logo />
          </div>
          <p className="font-mono text-xs tracking-[0.25em] text-stamp uppercase">{copy.kicker}</p>
          <h1 className="mt-1 text-4xl font-extrabold tracking-tight">{copy.title}</h1>

          <div className="mt-8 space-y-4">
            {mode === 'register' && (
              <Input label="Full name" value={form.name} onChange={set('name')} autoComplete="name" required />
            )}
            <Input label="Email" type="email" value={form.email} onChange={set('email')} autoComplete="email" required />
            <Input
              label="Password"
              type="password"
              value={form.password}
              onChange={set('password')}
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              hint={mode === 'register' ? 'At least 8 characters' : undefined}
              required
            />
          </div>

          {error && (
            <p role="alert" className="mt-5 rounded-lg bg-stamp/10 px-3 py-2 text-sm font-semibold text-stamp-dark">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="mt-6 w-full rounded-2xl bg-ink px-5 py-3.5 text-lg font-extrabold text-paper transition hover:bg-stamp disabled:opacity-60"
          >
            {busy ? 'One moment…' : copy.button}
          </button>

          <p className="mt-6 text-center text-sm text-ink-soft">
            {copy.switchText}{' '}
            <Link to={copy.switchTo} className="font-bold text-ink underline decoration-stamp decoration-2 underline-offset-4">
              {copy.switchLink}
            </Link>
          </p>
        </form>
      </main>
    </div>
  );
}

function Input({ label, hint, ...props }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      <input
        {...props}
        className="w-full rounded-xl border-2 border-ink/15 bg-white/70 px-4 py-3 focus:border-ink focus:outline-none"
      />
      {hint && <span className="mt-1 block font-mono text-[11px] text-ink-soft">{hint}</span>}
    </label>
  );
}

export function Logo({ light = false }) {
  return (
    <Link to="/" className={`inline-flex items-center gap-2 text-2xl font-extrabold tracking-tight ${light ? 'text-paper' : 'text-ink'}`}>
      <svg viewBox="0 0 64 64" className="h-8 w-8" aria-hidden>
        <path fill="#d9442b" d="M8 14h48v12a6 6 0 0 0 0 12v12H8V38a6 6 0 0 0 0-12z" />
        <path stroke={light ? '#1d1a16' : '#f4eee2'} strokeWidth="3" strokeDasharray="4 4" d="M42 16v32" />
      </svg>
      stub
    </Link>
  );
}

function BigTicket() {
  return (
    <div className="flex -rotate-3 drop-shadow-2xl">
      <div className="stub-main flex-1 rounded-l-2xl bg-stamp p-8">
        <p className="font-mono text-xs tracking-[0.3em] uppercase opacity-80">Stub presents</p>
        <p className="mt-3 text-6xl leading-[0.9] font-extrabold tracking-tighter">Your next<br />night out</p>
      </div>
      <div className="perforation w-[2px] bg-stamp text-paper/60" />
      <div className="stub-tail flex w-28 items-center justify-center rounded-r-2xl bg-stamp">
        <p className="rotate-90 font-mono text-sm font-bold tracking-[0.3em] whitespace-nowrap">ADMIT ONE</p>
      </div>
    </div>
  );
}
