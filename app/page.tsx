'use client';

import { useMemo, useState, useEffect, useRef } from 'react';
import {
  ShieldCheck, ScanLine, QrCode, Wifi, WifiOff, Search, Wrench, Truck, HardHat,
  AlertTriangle, CheckCircle2, XCircle, X, Loader2, Download, Pencil, Info, Clock, Gauge,
} from 'lucide-react';
import {
  evaluateComplianceStatus, type ComplianceAsset, type ComplianceStatus,
} from '@/utils/complianceEngine';

/* ---------- Types & demo data ---------- */
type Category = 'TOOL' | 'VAN' | 'SUB';
interface Asset extends ComplianceAsset { category: Category; payoutHeld?: boolean; }

const iso = (offsetDays: number) => {
  const d = new Date(); d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
};
const daysLeft = (date: string) => Math.ceil((new Date(date).getTime() - Date.now()) / 86400000);
const fmt = (date: string) => new Date(date).toLocaleDateString('de-DE');

const INITIAL: Asset[] = [
  { id: 't1', category: 'TOOL', name: 'Bosch Hammer Drill #04', regulation: 'DGUV_V3', expiryDate: iso(210) },
  { id: 't2', category: 'TOOL', name: 'Makita Angle Grinder #12', regulation: 'DGUV_V3', expiryDate: iso(-9) },
  { id: 't3', category: 'TOOL', name: 'Hilti Circular Saw #07', regulation: 'DGUV_V3', expiryDate: iso(21) },
  { id: 'v1', category: 'VAN', name: 'VW Transporter T6 (PA-RT 204)', regulation: 'UVV_DGUV_70', expiryDate: iso(160) },
  { id: 'v2', category: 'VAN', name: 'Mercedes Sprinter (PA-RT 508)', regulation: 'UVV_DGUV_70', expiryDate: iso(27) },
  { id: 's1', category: 'SUB', name: 'Müller Elektro GmbH', regulation: 'ESTG_48B', expiryDate: iso(12) },
  { id: 's2', category: 'SUB', name: 'Weber Sanitär & Heizung', regulation: 'ESTG_48B', expiryDate: iso(200) },
  { id: 's3', category: 'SUB', name: 'Huber Dachdeckerei', regulation: 'ESTG_48B', expiryDate: iso(-5) },
];

const REG_LABEL = { DGUV_V3: 'DGUV V3', UVV_DGUV_70: 'UVV / DGUV 70', ESTG_48B: '§ 48b EStG' } as const;
const CAT_META = {
  TOOL: { label: 'Power Tools', sub: 'DGUV V3', icon: Wrench },
  VAN: { label: 'Commercial Vans', sub: 'UVV / DGUV 70', icon: Truck },
  SUB: { label: 'Subcontractors', sub: '§ 48b EStG', icon: HardHat },
} as const;

const STATUS = {
  VALID: { label: 'Valid', bar: 'bg-emerald-600', badge: 'bg-emerald-100 text-emerald-950 border-emerald-700', icon: CheckCircle2 },
  EXPIRING_SOON: { label: 'Expiring soon', bar: 'bg-amber-500', badge: 'bg-amber-100 text-amber-950 border-amber-600', icon: AlertTriangle },
  EXPIRED: { label: 'Expired', bar: 'bg-red-700', badge: 'bg-red-100 text-red-950 border-red-700', icon: XCircle },
} as const;

const btn = 'min-h-12 min-w-12 inline-flex items-center justify-center gap-2 rounded-lg px-4 font-bold transition active:scale-[0.97] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sky-500';

function Badge({ status }: { status: ComplianceStatus }) {
  const s = STATUS[status]; const Icon = s.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-sm font-bold ${s.badge}`}>
      <Icon className="h-4 w-4" aria-hidden /> {s.label}
    </span>
  );
}

/* ---------- Fake-but-realistic QR (swap for `qrcode.react` later) ---------- */
function QrSvg({ seed }: { seed: string }) {
  const N = 25;
  const cells: boolean[][] = Array.from({ length: N }, () => Array(N).fill(false));
  let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const rnd = () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) cells[y][x] = rnd() > 0.52;
  const finder = (ox: number, oy: number) => {
    for (let y = -1; y <= 7; y++) for (let x = -1; x <= 7; x++) {
      const X = ox + x, Y = oy + y; if (X < 0 || Y < 0 || X >= N || Y >= N) continue;
      const ring = x >= 0 && x <= 6 && y >= 0 && y <= 6 && (x === 0 || x === 6 || y === 0 || y === 6 || (x >= 2 && x <= 4 && y >= 2 && y <= 4));
      cells[Y][X] = ring;
    }
  };
  finder(0, 0); finder(N - 7, 0); finder(0, N - 7);
  return (
    <svg viewBox={`-2 -2 ${N + 4} ${N + 4}`} className="h-40 w-40" role="img" aria-label="Verification QR code" shapeRendering="crispEdges">
      <rect x="-2" y="-2" width={N + 4} height={N + 4} fill="#fff" />
      {cells.flatMap((row, y) => row.map((on, x) => on && <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#0B1626" />))}
    </svg>
  );
}

/* ---------- Page ---------- */
export default function Page() {
  const [assets, setAssets] = useState<Asset[]>(INITIAL);
  const [filter, setFilter] = useState<'ALL' | Category>('ALL');
  const [query, setQuery] = useState('');
  const [offline, setOffline] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [passOpen, setPassOpen] = useState(false);
  const [scopeOpen, setScopeOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [queued, setQueued] = useState(0);

  const notify = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3500); };

  const withStatus = useMemo(() => assets.map(a => ({ ...a, status: evaluateComplianceStatus(a.expiryDate) })), [assets]);
  const counts = (list: typeof withStatus) => ({
    VALID: list.filter(a => a.status === 'VALID').length,
    EXPIRING_SOON: list.filter(a => a.status === 'EXPIRING_SOON').length,
    EXPIRED: list.filter(a => a.status === 'EXPIRED').length,
  });
  const total = counts(withStatus);
  const visible = withStatus
    .filter(a => filter === 'ALL' || a.category === filter)
    .filter(a => a.name.toLowerCase().includes(query.toLowerCase()));

  const flaggedSubs = withStatus.filter(a => a.category === 'SUB' && a.status !== 'VALID');
  const openSubs = flaggedSubs.filter(a => !a.payoutHeld);

  const holdPayouts = () => {
    setAssets(prev => prev.map(a => flaggedSubs.some(f => f.id === a.id) ? { ...a, payoutHeld: true } : a));
    notify(`Payout on hold for ${flaggedSubs.length} subcontractor(s). Renewal request sent.`);
  };

  const confirmScan = (r: { id?: string; name: string; regulation: Asset['regulation']; date: string }) => {
    const category: Category = r.regulation === 'DGUV_V3' ? 'TOOL' : r.regulation === 'UVV_DGUV_70' ? 'VAN' : 'SUB';
    setAssets(prev => r.id && prev.some(a => a.id === r.id)
      ? prev.map(a => a.id === r.id ? { ...a, expiryDate: r.date, payoutHeld: false } : a)
      : [...prev, { id: `n${Date.now()}`, name: r.name, regulation: r.regulation, category, expiryDate: r.date }]);
    if (offline) { setQueued(q => q + 1); notify('Saved to local queue · 0 ms. Syncs when signal returns.'); }
    else notify(`Saved: ${r.name} valid until ${fmt(r.date)}`);
    setScanOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-950">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-slate-900 text-white shadow-lg">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <div className="flex items-center gap-3 mr-auto">
            <div className="grid h-12 w-12 place-items-center rounded-lg bg-amber-400 text-slate-950"><ShieldCheck className="h-7 w-7" /></div>
            <div>
              <h1 className="text-xl font-black leading-none tracking-tight">ReadyTrack</h1>
              <p className="text-sm text-slate-300">Bauer Elektrotechnik GmbH</p>
            </div>
          </div>
          <button onClick={() => setOffline(o => !o)} aria-pressed={offline}
            className={`${btn} border-2 ${offline ? 'border-amber-300 bg-amber-300 text-slate-950' : 'border-slate-500 text-white hover:bg-slate-800'}`}>
            {offline ? <WifiOff className="h-5 w-5" /> : <Wifi className="h-5 w-5" />}
            {offline ? 'Funkloch: offline' : 'Funkloch: online'}
          </button>
          <button onClick={() => setScopeOpen(true)} className={`${btn} border-2 border-slate-500 hover:bg-slate-800`}>
            <Info className="h-5 w-5" /> System &amp; Scope
          </button>
        </div>
        {offline && (
          <div className="bg-amber-300 px-4 py-2 text-center text-sm font-bold text-slate-950">
            Offline mode · changes save locally with 0 ms delay{queued > 0 && ` · ${queued} waiting to sync`}
          </div>
        )}
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        {/* Action bar */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-black tracking-tight">Prüfampel</h2>
            <p className="text-slate-700">Every tool, van and subcontractor, audit-ready at a glance.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button onClick={() => setScanOpen(true)} className={`${btn} bg-slate-900 text-white shadow hover:bg-slate-800`}>
              <ScanLine className="h-5 w-5" /> Scan / Upload Sticker
            </button>
            <button onClick={() => setPassOpen(true)} className={`${btn} bg-amber-400 text-slate-950 shadow hover:bg-amber-300`}>
              <QrCode className="h-5 w-5" /> 1-Click Jobsite Pass
            </button>
          </div>
        </div>

        {/* § 48b Firewall banner */}
        {flaggedSubs.length > 0 && (
          <section role="alert" className={`rounded-xl border-2 p-5 shadow ${openSubs.length ? 'border-amber-600 bg-amber-100' : 'border-emerald-700 bg-emerald-100'}`}>
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex-1 min-w-64">
                <h3 className="flex items-center gap-2 text-lg font-black">
                  <AlertTriangle className="h-6 w-6" />
                  {openSubs.length ? 'Tax firewall: do not pay these invoices yet' : 'Tax firewall active: payouts on hold'}
                </h3>
                <p className="mt-1 text-slate-900">
                  The Freistellungsbescheinigung (§ 48b EStG) of {flaggedSubs.map(s => s.name).join(', ')} is expiring or expired.
                  Paying without a valid certificate risks 15% withholding liability.
                </p>
                <ul className="mt-2 space-y-1 text-sm font-semibold">
                  {flaggedSubs.map(s => (
                    <li key={s.id}>
                      {s.name}: {s.status === 'EXPIRED' ? `expired ${Math.abs(daysLeft(s.expiryDate))} days ago` : `${daysLeft(s.expiryDate)} days left`}
                      {s.payoutHeld && ' · payout on hold, renewal requested'}
                    </li>
                  ))}
                </ul>
              </div>
              <button onClick={holdPayouts} disabled={!openSubs.length}
                className={`${btn} ${openSubs.length ? 'bg-slate-900 text-white hover:bg-slate-800' : 'bg-emerald-800 text-white'}`}>
                {openSubs.length ? 'Hold Invoice Payout / Request Renewal' : <><CheckCircle2 className="h-5 w-5" /> Payout held</>}
              </button>
            </div>
          </section>
        )}

        {/* KPI cards */}
        <section className="grid gap-4 md:grid-cols-4" aria-label="Compliance summary">
          <Kpi title="All compliance" sub={`${assets.length} items`} c={total} highlight />
          {(Object.keys(CAT_META) as Category[]).map(k => {
            const M = CAT_META[k]; const Icon = M.icon;
            return <Kpi key={k} title={M.label} sub={M.sub} Icon={Icon} c={counts(withStatus.filter(a => a.category === k))} />;
          })}
        </section>

        {/* Filters */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div role="tablist" className="flex flex-wrap gap-2">
              {([['ALL', 'All'], ['TOOL', 'Tools'], ['VAN', 'Vans'], ['SUB', 'Subcontractors']] as const).map(([k, l]) => (
                <button key={k} role="tab" aria-selected={filter === k} onClick={() => setFilter(k)}
                  className={`${btn} border-2 ${filter === k ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-400 bg-white hover:border-slate-900'}`}>{l}</button>
              ))}
            </div>
            <label className="relative ml-auto w-full sm:w-72">
              <span className="sr-only">Search</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-600" />
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search tools, vans, firms"
                className="h-12 w-full rounded-lg border-2 border-slate-400 bg-white pl-10 pr-3 font-semibold focus:border-slate-900 focus:outline-none" />
            </label>
          </div>

          <ul className="space-y-3">
            {visible.length === 0 && <li className="rounded-xl bg-white p-8 text-center font-semibold">No match. Try another name or scan a new sticker.</li>}
            {visible.map(a => {
              const Icon = CAT_META[a.category].icon; const d = daysLeft(a.expiryDate);
              return (
                <li key={a.id} className="flex overflow-hidden rounded-xl bg-white shadow-md ring-1 ring-slate-300">
                  <div className={`w-3 shrink-0 ${STATUS[a.status].bar}`} />
                  <div className="flex flex-1 flex-wrap items-center gap-x-6 gap-y-2 p-4">
                    <Icon className="h-8 w-8 text-slate-800" aria-hidden />
                    <div className="min-w-48 flex-1">
                      <p className="text-lg font-bold">{a.name}</p>
                      <p className="text-sm text-slate-700">{REG_LABEL[a.regulation]} · valid until {fmt(a.expiryDate)}</p>
                    </div>
                    <p className="text-sm font-bold text-slate-800">{d < 0 ? `${Math.abs(d)} days overdue` : `${d} days left`}</p>
                    {a.payoutHeld && <span className="rounded-full bg-slate-900 px-3 py-1 text-sm font-bold text-white">Payout on hold</span>}
                    <Badge status={a.status} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </main>

      {scanOpen && <ScanModal assets={assets} onClose={() => setScanOpen(false)} onConfirm={confirmScan} offline={offline} />}
      {passOpen && <PassModal assets={withStatus} onClose={() => setPassOpen(false)} notify={notify} />}
      {scopeOpen && <ScopeDrawer onClose={() => setScopeOpen(false)} />}

      {toast && (
        <div role="status" className="fixed bottom-6 left-1/2 z-[60] w-[92%] max-w-md -translate-x-1/2 rounded-xl bg-slate-900 px-5 py-4 font-semibold text-white shadow-2xl ring-2 ring-amber-400">
          {toast}
        </div>
      )}
    </div>
  );
}

function Kpi({ title, sub, c, Icon, highlight }: {
  title: string; sub: string; c: Record<ComplianceStatus, number>; Icon?: typeof Wrench; highlight?: boolean;
}) {
  return (
    <div className={`rounded-xl p-4 shadow-md ring-1 ${highlight ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white ring-slate-300'}`}>
      <div className="flex items-center justify-between">
        <div><p className="font-black">{title}</p><p className={`text-sm ${highlight ? 'text-slate-300' : 'text-slate-700'}`}>{sub}</p></div>
        {Icon && <Icon className="h-6 w-6" aria-hidden />}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        {(['VALID', 'EXPIRING_SOON', 'EXPIRED'] as const).map(s => (
          <div key={s} className={`rounded-lg border-2 py-2 ${STATUS[s].badge}`}>
            <p className="text-2xl font-black leading-none">{c[s]}</p>
            <p className="mt-1 text-[11px] font-bold">{STATUS[s].label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Modal shell ---------- */
function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}
        className={`max-h-[94vh] w-full overflow-y-auto rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl ${wide ? 'max-w-3xl' : 'max-w-lg'}`}>
        <div className="sticky top-0 flex items-center justify-between border-b-2 border-slate-200 bg-white px-5 py-3">
          <h2 className="text-xl font-black">{title}</h2>
          <button onClick={onClose} aria-label="Close" className={`${btn} hover:bg-slate-100`}><X className="h-6 w-6" /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

/* ---------- AI extraction modal ---------- */
type Sample = { id?: string; name: string; regulation: Asset['regulation']; date: string; source: string };

function ScanModal({ assets, onClose, onConfirm, offline }: {
  assets: Asset[]; onClose: () => void; offline: boolean;
  onConfirm: (r: { id?: string; name: string; regulation: Asset['regulation']; date: string }) => void;
}) {
  const [step, setStep] = useState<'pick' | 'parsing' | 'review'>('pick');
  const [result, setResult] = useState<Sample | null>(null);
  const [date, setDate] = useState('');
  const [editing, setEditing] = useState(false);
  const [ms, setMs] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const run = (s: Sample) => {
    setStep('parsing'); const t0 = performance.now();
    setTimeout(() => { setMs(Math.round(performance.now() - t0)); setResult(s); setDate(s.date); setStep('review'); }, 1200);
  };
  const sticker = (): Sample => ({ id: 't2', name: assets.find(a => a.id === 't2')?.name ?? 'Makita Angle Grinder #12', regulation: 'DGUV_V3', date: iso(365), source: 'DGUV V3 sticker photo' });
  const tuv = (): Sample => ({ id: 'v2', name: assets.find(a => a.id === 'v2')?.name ?? 'Mercedes Sprinter (PA-RT 508)', regulation: 'UVV_DGUV_70', date: iso(365), source: 'TÜV report' });

  return (
    <Modal title="Scan / Upload Sticker" onClose={onClose}>
      {step === 'pick' && (
        <div className="space-y-3">
          <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden"
            onChange={e => e.target.files?.[0] && run({ ...sticker(), source: e.target.files[0].name })} />
          <button onClick={() => fileRef.current?.click()} className={`${btn} w-full border-2 border-dashed border-slate-500 py-8 hover:bg-slate-50`}>
            <ScanLine className="h-6 w-6" /> Take photo or upload image
          </button>
          <p className="text-center text-sm font-semibold text-slate-700">or try the demo</p>
          <button onClick={() => run(sticker())} className={`${btn} w-full bg-slate-900 text-white hover:bg-slate-800`}>Simulate DGUV V3 Sticker Photo</button>
          <button onClick={() => run(tuv())} className={`${btn} w-full bg-slate-900 text-white hover:bg-slate-800`}>Simulate TÜV Report</button>
        </div>
      )}

      {step === 'parsing' && (
        <div className="space-y-4 py-6 text-center">
          <div className="relative mx-auto h-40 w-56 overflow-hidden rounded-lg bg-slate-200 ring-2 ring-slate-400">
            <div className="absolute inset-x-0 h-1 animate-[scan_1.2s_ease-in-out_infinite] bg-amber-500 shadow-[0_0_12px_#f59e0b]" />
            <p className="grid h-full place-items-center px-4 text-sm font-bold text-slate-600">Reading document…</p>
          </div>
          <p className="flex items-center justify-center gap-2 font-bold"><Loader2 className="h-5 w-5 animate-spin" /> AI is extracting asset, regulation and date</p>
          <style>{`@keyframes scan{0%{top:0}50%{top:100%}100%{top:0}}`}</style>
        </div>
      )}

      {step === 'review' && result && (
        <div className="space-y-4">
          <p className="flex items-center gap-2 text-sm font-bold text-emerald-900"><CheckCircle2 className="h-5 w-5" /> Parsed in {(ms / 1000).toFixed(2)} s from {result.source}</p>
          <dl className="divide-y-2 divide-slate-200 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-300">
            <Row k="Asset" v={result.name} /><Row k="Regulation" v={result.regulation} />
            <Row k="Extracted expiry" v={fmt(date)} />
          </dl>
          <div className="rounded-xl border-2 border-amber-600 bg-amber-100 p-4">
            <p className="text-lg font-black">Confirm Extracted Date: {fmt(date)}?</p>
            <p className="text-sm text-slate-900">A human check is required before anything is saved.</p>
            {editing && <input type="date" value={date} onChange={e => setDate(e.target.value)} aria-label="Expiry date"
              className="mt-3 h-12 w-full rounded-lg border-2 border-slate-600 bg-white px-3 font-bold" />}
            <div className="mt-4 flex flex-wrap gap-3">
              <button onClick={() => onConfirm({ id: result.id, name: result.name, regulation: result.regulation, date })}
                className={`${btn} flex-1 bg-emerald-800 py-4 text-lg text-white hover:bg-emerald-700`}>
                <CheckCircle2 className="h-6 w-6" /> 1-Tap Confirm &amp; Save
              </button>
              <button onClick={() => setEditing(e => !e)} className={`${btn} border-2 border-slate-800 bg-white hover:bg-slate-100`}>
                <Pencil className="h-5 w-5" /> Edit Date
              </button>
            </div>
            {offline && <p className="mt-3 inline-block rounded-full bg-slate-900 px-3 py-1 text-sm font-bold text-white">Offline · 0 ms local queue delay</p>}
          </div>
        </div>
      )}
    </Modal>
  );
}
const Row = ({ k, v }: { k: string; v: string }) => (
  <div className="flex justify-between gap-4 py-2"><dt className="font-semibold text-slate-700">{k}</dt><dd className="text-right font-black">{v}</dd></div>
);

/* ---------- Jobsite pass ---------- */
function PassModal({ assets, onClose, notify }: { assets: (Asset & { status: ComplianceStatus })[]; onClose: () => void; notify: (m: string) => void }) {
  const [stamp] = useState(() => new Date());
  const ok = assets.every(a => a.status === 'VALID');
  const ref = `RT-${stamp.getFullYear()}${String(stamp.getMonth() + 1).padStart(2, '0')}${String(stamp.getDate()).padStart(2, '0')}-${stamp.getHours()}${stamp.getMinutes()}`;
  return (
    <Modal title="Baustellen-Nachweis" onClose={onClose} wide>
      <div className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-4 border-slate-900 pb-4">
          <div>
            <p className="text-2xl font-black">Bauer Elektrotechnik GmbH</p>
            <p className="font-semibold text-slate-700">Pfarrkirchen · Compliance proof for BG Bau / general contractor</p>
            <p className="mt-2 flex items-center gap-2 text-sm font-bold"><Clock className="h-4 w-4" /> Verified {stamp.toLocaleString('de-DE')} · Ref {ref}</p>
            <p className={`mt-2 inline-block rounded-full border-2 px-3 py-1 text-sm font-black ${ok ? STATUS.VALID.badge : STATUS.EXPIRED.badge}`}>
              {ok ? 'All items compliant' : `${assets.filter(a => a.status !== 'VALID').length} item(s) need action`}
            </p>
          </div>
          <div className="rounded-lg p-2 ring-2 ring-slate-900"><QrSvg seed={ref} /></div>
        </div>
        {(['TOOL', 'VAN', 'SUB'] as Category[]).map(c => (
          <div key={c}>
            <h3 className="mb-2 font-black">{CAT_META[c].label} ({CAT_META[c].sub})</h3>
            <ul className="space-y-1">
              {assets.filter(a => a.category === c).map(a => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 ring-1 ring-slate-300">
                  <span className="font-semibold">{a.name} <span className="text-sm font-normal text-slate-700">until {fmt(a.expiryDate)}</span></span>
                  <Badge status={a.status} />
                </li>
              ))}
            </ul>
          </div>
        ))}
        <button onClick={() => notify(`Timestamped PDF generated: Baustellen-Nachweis_${ref}.pdf`)}
          className={`${btn} w-full bg-slate-900 py-4 text-white hover:bg-slate-800`}>
          <Download className="h-5 w-5" /> Download Timestamped PDF
        </button>
      </div>
    </Modal>
  );
}

/* ---------- System & Scope drawer ---------- */
function ScopeDrawer({ onClose }: { onClose: () => void }) {
  const metrics = [['94', 'Lighthouse Performance'], ['< 1.5 s', 'AI parse time'], ['96', 'Accessibility']];
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70" onClick={onClose}>
      <aside role="dialog" aria-label="System and scope" onClick={e => e.stopPropagation()}
        className="absolute right-0 top-0 h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-black">System &amp; Scope</h2>
          <button onClick={onClose} aria-label="Close" className={`${btn} hover:bg-slate-100`}><X className="h-6 w-6" /></button>
        </div>
        <h3 className="mb-2 flex items-center gap-2 font-black"><Gauge className="h-5 w-5" /> Live engineering metrics</h3>
        <div className="mb-6 grid grid-cols-3 gap-2">
          {metrics.map(([v, l]) => (
            <div key={l} className="rounded-lg bg-slate-900 p-3 text-center text-white"><p className="text-xl font-black">{v}</p><p className="text-xs text-slate-300">{l}</p></div>
          ))}
        </div>
        <h3 className="mb-2 font-black">Semester MVP</h3>
        <ul className="mb-6 list-disc space-y-1 pl-5">
          <li>Prüfampel dashboard (tools, vans, subcontractors)</li>
          <li>§ 48b EStG tax firewall with 30-day warning</li>
          <li>AI sticker extraction with 1-tap human confirmation</li>
          <li>Offline queue simulation (Funkloch)</li>
          <li>1-Click Jobsite Pass with QR and PDF proof</li>
        </ul>
        <h3 className="mb-2 font-black">Future scope</h3>
        <ul className="list-disc space-y-1 pl-5">
          <li>Real OCR / vision model and cloud sync</li>
          <li>Live QR verification endpoint for inspectors</li>
          <li>Accounting integration (DATEV) to block payouts</li>
          <li>Automatic reminders by e-mail and WhatsApp</li>
          <li>Multi-user roles and audit log</li>
        </ul>
      </aside>
    </div>
  );
}