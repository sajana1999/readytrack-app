'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { friendlyError } from '@/utils/errors';
import { useToast } from '@/components/ToastProvider';
import AuthShell from '@/components/AuthShell';

const input = 'h-12 w-full rounded-lg border-2 border-slate-400 bg-white px-3 font-semibold focus:border-slate-900 focus:outline-none';

export default function OnboardingPage() {
  const toast = useToast();
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const { error } = await createClient().rpc('create_company', { company_name: name, company_city: city || null });
      if (error && !error.message.includes('already in a company')) return toast.error(friendlyError(error.message));
      toast.success('Company created. Welcome to ReadyTrack!');
      window.location.assign('/');
    } catch (err) {
      toast.error(friendlyError(err instanceof Error ? err.message : undefined));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Set up your company" subtitle="You become the owner. You can invite your team later.">
      <form onSubmit={submit} className="space-y-4">
        <label className="block"><span className="mb-1 block font-bold">Company name</span>
          <input className={input} value={name} onChange={(e) => setName(e.target.value)} required minLength={2} placeholder="e.g. Bauer Elektrotechnik GmbH" /></label>
        <label className="block"><span className="mb-1 block font-bold">City</span>
          <input className={input} value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Pfarrkirchen" /></label>
        <button disabled={busy} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-slate-900 font-bold text-white hover:bg-slate-800 disabled:opacity-60">
          {busy && <Loader2 className="h-5 w-5 animate-spin" />} Create company
        </button>
      </form>
    </AuthShell>
  );
}
