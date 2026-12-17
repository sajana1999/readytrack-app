'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/utils/supabase/client';

export default function AuthButton() {
  const [email, setEmail] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));
  }, []);

  if (email === undefined) return null;

  const cls = 'min-h-12 inline-flex items-center rounded-lg border-2 border-slate-500 px-4 font-bold text-white hover:bg-slate-800';

  if (!email) return <a href="/login" className={cls}>Log in</a>;

  return (
    <div className="flex items-center gap-2">
      <span className="hidden text-sm text-slate-300 sm:inline">{email}</span>
      <button
        className={cls}
        onClick={async () => {
          await createClient().auth.signOut();
          window.location.assign('/login');
        }}
      >
        Log out
      </button>
    </div>
  );
}
