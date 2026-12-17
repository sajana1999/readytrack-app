import { ShieldCheck, ScanLine, QrCode, Gauge } from 'lucide-react';

function Logo({ light }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="grid h-12 w-12 place-items-center rounded-lg bg-amber-400 text-slate-950"><ShieldCheck className="h-7 w-7" /></div>
      <span className={`text-2xl font-black tracking-tight ${light ? 'text-white' : 'text-slate-950'}`}>ReadyTrack</span>
    </div>
  );
}

export default function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  const points = [
    [Gauge, 'Tools, vans and subcontractors on one traffic light'],
    [ScanLine, 'Scan a sticker, confirm the date with one tap'],
    [QrCode, 'Jobsite pass with QR code for inspections'],
  ] as const;
  return (
    <main className="grid min-h-screen bg-slate-100 lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-slate-900 p-12 text-white lg:flex">
        <Logo light />
        <div className="space-y-8">
          <h2 className="text-4xl font-black leading-tight">Every inspection deadline.<br />One traffic light.</h2>
          <ul className="space-y-5 text-lg">
            {points.map(([Icon, text]) => (
              <li key={text} className="flex items-center gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-slate-800 text-amber-400"><Icon className="h-6 w-6" /></span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-slate-400">Built for German trade businesses (Handwerksbetriebe).</p>
      </aside>
      <section className="grid place-items-center px-4 py-10">
        <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl ring-1 ring-slate-300 sm:p-8">
          <div className="mb-6 lg:hidden"><Logo /></div>
          <h1 className="text-2xl font-black">{title}</h1>
          <p className="mb-6 text-slate-700">{subtitle}</p>
          {children}
        </div>
      </section>
    </main>
  );
}
