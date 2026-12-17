import { SearchX } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 px-4">
      <div className="max-w-md space-y-4 rounded-2xl bg-white p-8 text-center shadow-xl ring-1 ring-slate-300">
        <SearchX className="mx-auto h-10 w-10 text-slate-700" />
        <h1 className="text-2xl font-black">Page not found</h1>
        <p className="text-slate-700">This page does not exist or was moved.</p>
        <a href="/" className="inline-flex min-h-12 items-center rounded-lg bg-slate-900 px-5 font-bold text-white hover:bg-slate-800">Go to start</a>
      </div>
    </main>
  );
}
