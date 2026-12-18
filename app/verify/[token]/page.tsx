import { ShieldCheck, CheckCircle2, AlertTriangle, XCircle, Clock } from 'lucide-react';
import { createClient } from '@/utils/supabase/server';
import { evaluateComplianceStatus } from '@/utils/complianceEngine';

export const metadata = { title: 'Baustellen-Nachweis | ReadyTrack', robots: { index: false, follow: false } };

type PassData = {
  company: string; issued_at: string; expires_at: string;
  assets: { name: string; category: string; regulation: string; expiry_date: string }[];
};
const REG: Record<string, string> = { DGUV_V3: 'DGUV V3', UVV_DGUV_70: 'UVV / DGUV 70', BETRSICHV: 'BetrSichV', ESTG_48B: '§ 48b EStG', STVG_21: '§ 21 StVG' };
const CAT: Record<string, string> = { tool: 'Power tools / Elektrowerkzeuge', van: 'Vehicles / Fahrzeuge', ladder: 'Ladders / Leitern', subcontractor: 'Subcontractors / Nachunternehmer', staff: 'Staff / Mitarbeiter' };
const BADGE = {
  VALID: { cls: 'bg-emerald-100 text-emerald-950 border-emerald-700', icon: CheckCircle2, label: 'Valid / Gültig' },
  EXPIRING_SOON: { cls: 'bg-amber-100 text-amber-950 border-amber-600', icon: AlertTriangle, label: 'Expiring soon / Läuft bald ab' },
  EXPIRED: { cls: 'bg-red-100 text-red-950 border-red-700', icon: XCircle, label: 'Expired / Abgelaufen' },
} as const;

export default async function VerifyPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let pass: PassData | null = null;
  if (/^[a-f0-9]{32}$/.test(token)) {
    const supabase = await createClient();
    const { data } = await supabase.rpc('get_site_pass', { pass_token: token });
    pass = (data as PassData | null) ?? null;
  }

  if (!pass) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-100 px-4">
        <div className="max-w-md space-y-3 rounded-2xl bg-white p-8 text-center shadow-xl ring-1 ring-slate-300">
          <XCircle className="mx-auto h-10 w-10 text-red-700" />
          <h1 className="text-2xl font-black">Pass not valid</h1>
          <p className="text-slate-700">This jobsite pass is invalid or has expired. Please ask the company for a new one.<br />Dieser Nachweis ist ungültig oder abgelaufen.</p>
        </div>
      </main>
    );
  }

  const rows = pass.assets.map((a) => ({ ...a, status: evaluateComplianceStatus(a.expiry_date) }));
  const open = rows.filter((r) => r.status !== 'VALID').length;
  const cats = Object.keys(CAT).filter((c) => rows.some((r) => r.category === c));
  const fmt = (d: string) => new Date(d).toLocaleDateString('de-DE');

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8 text-slate-950">
      <div className="mx-auto max-w-3xl space-y-5 rounded-2xl bg-white p-6 shadow-xl ring-1 ring-slate-300 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-lg bg-amber-400 text-slate-950"><ShieldCheck className="h-7 w-7" /></div>
          <div><p className="text-sm font-bold text-slate-700">ReadyTrack · Baustellen-Nachweis</p><h1 className="text-2xl font-black">{pass.company}</h1></div>
        </div>
        <div className="space-y-2 border-b-4 border-slate-900 pb-4">
          <p className="flex items-center gap-2 text-sm font-bold"><Clock className="h-4 w-4" /> Issued / Ausgestellt: {new Date(pass.issued_at).toLocaleString('de-DE', { timeZone: 'Europe/Berlin' })} · Valid until / Gültig bis: {new Date(pass.expires_at).toLocaleString('de-DE', { timeZone: 'Europe/Berlin' })}</p>
          <p className={`inline-block rounded-full border-2 px-3 py-1 text-sm font-black ${open ? BADGE.EXPIRED.cls : BADGE.VALID.cls}`}>
            {open ? `${open} item(s) need action / Handlungsbedarf` : 'All items compliant / Alle Einträge konform'}
          </p>
          <p className="text-xs text-slate-600">Status calculated live from the company&apos;s records / Status live aus den Daten des Unternehmens berechnet.</p>
        </div>
        {cats.map((c) => (
          <div key={c}>
            <h2 className="mb-2 font-black">{CAT[c]}</h2>
            <ul className="space-y-1">
              {rows.filter((r) => r.category === c).map((r, i) => {
                const B = BADGE[r.status]; const Icon = B.icon;
                return (
                  <li key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 ring-1 ring-slate-300">
                    <span className="font-semibold">{r.name} <span className="text-sm font-normal text-slate-700">{REG[r.regulation] ?? r.regulation} · {fmt(r.expiry_date)}</span></span>
                    <span className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-sm font-bold ${B.cls}`}><Icon className="h-4 w-4" /> {B.label}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </main>
  );
}
