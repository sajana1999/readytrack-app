'use client';

import { useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';

export default function SignOutButton() {
  const router = useRouter();
  return (
    <button
      onClick={async () => { await createClient().auth.signOut(); router.replace('/login'); router.refresh(); }}
      className="min-h-12 rounded-lg border-2 border-slate-400 px-4 font-bold hover:border-slate-900"
    >
      Log out
    </button>
  );
}
