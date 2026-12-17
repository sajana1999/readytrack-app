'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';

const input = 'h-12 w-full rounded-lg border-2 border-slate-400 bg-white px-3 font-semibold focus:border-slate-900 focus:outline-none';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (password.length < 8) return setMsg('Password must be at least 8 characters.');
    setBusy(true);
    const supabase = createClient();
    const { data, error } =
      mode === 'in'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password, options: { data: { full_name: name } } });
    setBusy(false);
    if (error) return setMsg(error.message);
    if (mode === 'up' && !data.session) return setMsg('Check your e-mail to confirm your account, then log in.');
    router.replace('/');
    router.refresh();
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 px-4">
      <form onSubmit={submit} className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl ring-1 ring-slate-300">
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-lg bg-amber-400 text-slate-950"><ShieldCheck className="h-7 w-7" /></div>
          <div>
            <h1 className="text-2xl font-black leading-none">ReadyTrack</h1>
            <p className="text-sm text-slate-700">{mode === 'in' ? 'Log in to your company' : 'Create your account'}</p>
          </div>
        </div>
        {mode === 'up' && (
          <label className="block"><span className="mb-1 block font-bold">Full name</span>
            <input className={input} value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" /></label>
        )}
        <label className="block"><span className="mb-1 block font-bold">E-mail</span>
          <input className={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label>
        <label className="block"><span className="mb-1 block font-bold">Password (min. 8 characters)</span>
          <input className={input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required
            autoComplete={mode === 'in' ? 'current-password' : 'new-password'} /></label>
        {msg && <p role="alert" className="rounded-lg border-2 border-amber-600 bg-amber-100 p-3 text-sm font-semibold text-amber-950">{msg}</p>}
        <button disabled={busy} className="min-h-12 w-full rounded-lg bg-slate-900 font-bold text-white hover:bg-slate-800 disabled:opacity-60">
          {busy ? 'Please wait…' : mode === 'in' ? 'Log in' : 'Create account'}
        </button>
        <button type="button" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg(null); }}
          className="min-h-12 w-full rounded-lg border-2 border-slate-400 font-bold hover:border-slate-900">
          {mode === 'in' ? 'New here? Create an account' : 'I already have an account'}
        </button>
        <a href="/demo" className="block text-center text-sm font-semibold text-slate-700 underline">Open the demo without logging in</a>
      </form>
    </main>
  );
}
