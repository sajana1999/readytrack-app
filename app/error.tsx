'use client';

import { AlertTriangle } from 'lucide-react';

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 px-4">
      <div className="max-w-md space-y-4 rounded-2xl bg-white p-8 text-center shadow-xl ring-1 ring-slate-300">
        <AlertTriangle className="mx-auto h-10 w-10 text-amber-600" />
        <h1 className="text-2xl font-black">Something went wrong</h1>
        <p className="text-slate-700">Please try again. If it keeps happening, log out and log in again.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <button onClick={reset} className="min-h-12 rounded-lg bg-slate-900 px-5 font-bold text-white hover:bg-slate-800">Try again</button>
          <a href="/" className="inline-flex min-h-12 items-center rounded-lg border-2 border-slate-400 px-5 font-bold hover:border-slate-900">Go to start</a>
        </div>
      </div>
    </main>
  );
}
