'use client';

import { LogOut } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';

export default function SignOutButton({ variant = 'light' }: { variant?: 'light' | 'dark' }) {
  const cls = variant === 'dark'
    ? 'border-slate-500 text-white hover:bg-slate-800'
    : 'border-slate-400 text-slate-950 hover:border-slate-900';
  return (
    <button
      onClick={async () => { await createClient().auth.signOut(); window.location.assign('/login'); }}
      className={`inline-flex min-h-12 items-center gap-2 rounded-lg border-2 px-4 font-bold ${cls}`}
    >
      <LogOut className="h-5 w-5" /> Log out
    </button>
  );
}
