'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';

const input = 'h-12 w-full rounded-lg border-2 border-slate-400 bg-white px-3 font-semibold focus:border-slate-900 focus:outline-none';

export default function OnboardingPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const supabase = createClient();
    const { error } = await supabase.rpc('create_company', { company_name: name, company_city: city || null });
    setBusy(false);
    if (error) return setMsg(error.message);
    router.replace('/');
    router.refresh();
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 px-4">
      <form onSubmit={submit} className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl ring-1 ring-slate-300">
        <h1 className="text-2xl font-black">Set up your company</h1>
        <p className="text-slate-700">You will become the owner. You can invite your team later.</p>
        <label className="block"><span className="mb-1 block font-bold">Company name</span>
          <input className={input} value={name} onChange={(e) => setName(e.target.value)} required minLength={2} /></label>
        <label className="block"><span className="mb-1 block font-bold">City</span>
          <input className={input} value={city} onChange={(e) => setCity(e.target.value)} /></label>
        {msg && <p role="alert" className="rounded-lg border-2 border-red-700 bg-red-100 p-3 text-sm font-semibold text-red-950">{msg}</p>}
        <button disabled={busy} className="min-h-12 w-full rounded-lg bg-slate-900 font-bold text-white hover:bg-slate-800 disabled:opacity-60">
          {busy ? 'Creating…' : 'Create company'}
        </button>
      </form>
    </main>
  );
}
