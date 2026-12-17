'use client';

import { useState } from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { friendlyError } from '@/utils/errors';
import { useToast } from '@/components/ToastProvider';
import AuthShell from '@/components/AuthShell';

const input = 'h-12 w-full rounded-lg border-2 border-slate-400 bg-white px-3 font-semibold focus:border-slate-900 focus:outline-none';

export default function LoginPage() {
  const toast = useToast();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) return toast.warning('Password must be at least 8 characters.');
    setBusy(true);
    try {
      const supabase = createClient();
      const { data, error } = mode === 'in'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password, options: { data: { full_name: name } } });
      if (error) return toast.error(friendlyError(error.message));
      if (mode === 'up' && !data.session) {
        toast.info('Check your e-mail to confirm your account, then log in.');
        return setMode('in');
      }
      toast.success(mode === 'in' ? 'Welcome back!' : 'Account created.');
      window.location.assign('/');
    } catch (err) {
      toast.error(friendlyError(err instanceof Error ? err.message : undefined));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title={mode === 'in' ? 'Log in' : 'Create your account'}
      subtitle={mode === 'in' ? 'Welcome back. Log in to see your traffic light.' : 'Set up ReadyTrack for your company in two minutes.'}>
      <form onSubmit={submit} className="space-y-4">
        {mode === 'up' && (
          <label className="block"><span className="mb-1 block font-bold">Full name</span>
            <input className={input} value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" /></label>
        )}
        <label className="block"><span className="mb-1 block font-bold">E-mail</span>
          <input className={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label>
        <label className="block"><span className="mb-1 block font-bold">Password</span>
          <span className="relative block">
            <input className={`${input} pr-14`} type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)}
              required autoComplete={mode === 'in' ? 'current-password' : 'new-password'} />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}
              className="absolute right-0 top-0 grid h-12 w-12 place-items-center text-slate-700 hover:text-slate-950">
              {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </span>
          {mode === 'up' && <span className="mt-1 block text-sm text-slate-700">At least 8 characters.</span>}
        </label>
        <button disabled={busy} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-slate-900 font-bold text-white hover:bg-slate-800 disabled:opacity-60">
          {busy && <Loader2 className="h-5 w-5 animate-spin" />}
          {mode === 'in' ? 'Log in' : 'Create account'}
        </button>
        <button type="button" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}
          className="min-h-12 w-full rounded-lg border-2 border-slate-400 font-bold hover:border-slate-900">
          {mode === 'in' ? 'New here? Create an account' : 'I already have an account'}
        </button>
        <a href="/demo" className="block text-center text-sm font-semibold text-slate-700 underline">Open the demo without logging in</a>
      </form>
    </AuthShell>
  );
}
