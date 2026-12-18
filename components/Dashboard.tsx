'use client';

import { useMemo, useState, useEffect } from 'react';
import {
  Search, Wrench, Truck, HardHat, AlertTriangle, CheckCircle2, XCircle, X, Loader2, Plus, Pencil, Trash2, ShieldCheck, ScanLine, QrCode, ListChecks,
} from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { evaluateComplianceStatus, type ComplianceStatus } from '@/utils/complianceEngine';
import { dict, type Dict, type Lang } from '@/utils/i18n';
import { friendlyError } from '@/utils/errors';
import { useToast } from '@/components/ToastProvider';
import TrafficLight from '@/components/TrafficLight';
import SignOutButton from '@/app/SignOutButton';
import ScanModal from '@/components/ScanModal';
import PassModal from '@/components/PassModal';

type Category = 'tool' | 'van' | 'ladder' | 'subcontractor' | 'staff';
type Main = 'tool' | 'van' | 'subcontractor';
type Regulation = 'DGUV_V3' | 'UVV_DGUV_70' | 'BETRSICHV' | 'ESTG_48B' | 'STVG_21';
type Role = 'owner' | 'admin' | 'worker' | 'auditor';
export interface DbAsset { id: string; category: Category; name: string; regulation: Regulation; expiry_date: string; payout_held: boolean }

const COLS = 'id, category, name, regulation, expiry_date, payout_held';
const MAIN: Main[] = ['tool', 'van', 'subcontractor'];
const REG_FOR: Record<Category, Regulation> = { tool: 'DGUV_V3', van: 'UVV_DGUV_70', ladder: 'BETRSICHV', subcontractor: 'ESTG_48B', staff: 'STVG_21' };
const REG_LABEL: Record<Regulation, string> = { DGUV_V3: 'DGUV V3', UVV_DGUV_70: 'UVV / DGUV 70', BETRSICHV: 'BetrSichV', ESTG_48B: '§ 48b EStG', STVG_21: '§ 21 StVG' };
const ICON = { tool: Wrench, van: Truck, subcontractor: HardHat, ladder: Wrench, staff: HardHat } as const;
const KEY = { tool: 'TOOL', van: 'VAN', subcontractor: 'SUB' } as const;

const STATUS = {
  VALID: { bar: 'bg-emerald-600', badge: 'bg-emerald-100 text-emerald-950 border-emerald-700', icon: CheckCircle2 },
  EXPIRING_SOON: { bar: 'bg-amber-500', badge: 'bg-amber-100 text-amber-950 border-amber-600', icon: AlertTriangle },
  EXPIRED: { bar: 'bg-red-700', badge: 'bg-red-100 text-red-950 border-red-700', icon: XCircle },
} as const;

const btn = 'min-h-12 min-w-12 inline-flex items-center justify-center gap-2 rounded-lg px-4 font-bold transition active:scale-[0.97] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sky-500';
const field = 'h-12 w-full rounded-lg border-2 border-slate-400 bg-white px-3 font-semibold focus:border-slate-900 focus:outline-none';
const daysLeft = (d: string) => Math.ceil((new Date(d).getTime() - Date.now()) / 86400000);

function Badge({ status, T }: { status: ComplianceStatus; T: Dict }) {
  const s = STATUS[status]; const Icon = s.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-sm font-bold ${s.badge}`}>
      <Icon className="h-4 w-4" aria-hidden /> {T.status[status]}
    </span>
  );
}

function Kpi({ T, title, sub, c, Icon, highlight }: {
  T: Dict; title: string; sub: string; c: Record<ComplianceStatus, number>; Icon?: typeof Wrench; highlight?: boolean;
}) {
  return (
    <div className={`rounded-xl p-4 shadow-md ring-1 ${highlight ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white ring-slate-300'}`}>
      <div className="flex items-center justify-between">
        <div><p className="font-black">{title}</p><p className={`text-sm ${highlight ? 'text-slate-300' : 'text-slate-700'}`}>{sub}</p></div>
        {Icon && <Icon className="h-6 w-6" aria-hidden />}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        {(['VALID', 'EXPIRING_SOON', 'EXPIRED'] as const).map((s) => (
          <div key={s} className={`rounded-lg border-2 py-2 ${STATUS[s].badge}`}>
            <p className="text-2xl font-black leading-none">{c[s]}</p>
            <p className="mt-1 text-[11px] font-bold">{T.status[s]}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Modal({ title, onClose, close, children }: { title: string; onClose: () => void; close: string; children: React.ReactNode }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 sm:items-center sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="max-h-[94vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b-2 border-slate-200 px-5 py-3">
          <h2 className="text-xl font-black">{title}</h2>
          <button onClick={onClose} aria-label={close} className={`${btn} hover:bg-slate-100`}><X className="h-6 w-6" /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

function AssetForm({ T, initial, onSave, onClose }: {
  T: Dict; initial?: DbAsset; onClose: () => void;
  onSave: (v: { name: string; category: Category; expiry_date: string }) => Promise<boolean>;
}) {
  const toast = useToast();
  const [name, setName] = useState(initial?.name ?? '');
  const [category, setCategory] = useState<Category>(initial?.category ?? 'tool');
  const [date, setDate] = useState(initial?.expiry_date ?? '');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return toast.warning(`${T.fName}: min. 2`);
    if (!date) return toast.warning(`${T.fExpiry}?`);
    setBusy(true);
    const ok = await onSave({ name: name.trim(), category, expiry_date: date });
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <Modal title={initial ? T.editAsset : T.addAsset} onClose={onClose} close={T.close}>
      <form onSubmit={submit} className="space-y-4">
        <label className="block"><span className="mb-1 block font-bold">{T.fName}</span>
          <input className={field} value={name} onChange={(e) => setName(e.target.value)} placeholder={T.nameHint} required /></label>
        <label className="block"><span className="mb-1 block font-bold">{T.fCategory}</span>
          <select className={field} value={category} onChange={(e) => setCategory(e.target.value as Category)}>
            {(initial && !MAIN.includes(initial.category as Main) ? [initial.category as Main, ...MAIN] : MAIN).map((c) => (
              <option key={c} value={c}>{c in KEY ? T.cat[KEY[c as Main]] : c} ({REG_LABEL[REG_FOR[c]]})</option>
            ))}
          </select></label>
        <label className="block"><span className="mb-1 block font-bold">{T.fExpiry}</span>
          <input className={field} type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></label>
        <div className="flex gap-3">
          <button disabled={busy} className={`${btn} flex-1 bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60`}>
            {busy && <Loader2 className="h-5 w-5 animate-spin" />} {T.save}
          </button>
          <button type="button" onClick={onClose} className={`${btn} border-2 border-slate-400 hover:border-slate-900`}>{T.cancel}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function Dashboard({ initialAssets, companyId, companyName, city, userId, email, role, fullName }: {
  initialAssets: DbAsset[]; companyId: string; companyName: string; city?: string | null;
  userId: string; email?: string; role: Role; fullName: string;
}) {
  const toast = useToast();
  const supabase = useMemo(() => createClient(), []);
  const [lang, setLang] = useState<Lang>('en');
  const T = dict[lang];
  const fmt = (d: string) => new Date(d).toLocaleDateString(T.locale);

  const [assets, setAssets] = useState<DbAsset[]>(initialAssets);
  const [filter, setFilter] = useState<'ALL' | Main>('ALL');
  const [query, setQuery] = useState('');
  const [form, setForm] = useState<{ asset?: DbAsset } | null>(null);
  const [deleting, setDeleting] = useState<DbAsset | null>(null);
  const [delBusy, setDelBusy] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [passOpen, setPassOpen] = useState(false);

  const canEdit = role !== 'auditor';
  const canDelete = role === 'owner' || role === 'admin';

  const rows = useMemo(
    () => assets.map((a) => ({ ...a, status: evaluateComplianceStatus(a.expiry_date) })).sort((a, b) => a.expiry_date.localeCompare(b.expiry_date)),
    [assets],
  );
  const counts = (list: typeof rows) => ({
    VALID: list.filter((a) => a.status === 'VALID').length,
    EXPIRING_SOON: list.filter((a) => a.status === 'EXPIRING_SOON').length,
    EXPIRED: list.filter((a) => a.status === 'EXPIRED').length,
  });
  const visible = rows
    .filter((a) => filter === 'ALL' || a.category === filter)
    .filter((a) => a.name.toLowerCase().includes(query.toLowerCase()));
  const flagged = rows.filter((a) => a.category === 'subcontractor' && a.status !== 'VALID');
  const open = flagged.filter((a) => !a.payout_held);

  const save = async (v: { name: string; category: Category; expiry_date: string }, existing?: DbAsset) => {
    const regulation = REG_FOR[v.category];
    if (existing) {
      const payout_held = v.category === 'subcontractor' && evaluateComplianceStatus(v.expiry_date) !== 'VALID' ? existing.payout_held : false;
      const { data, error } = await supabase.from('assets')
        .update({ ...v, regulation, payout_held, updated_at: new Date().toISOString() })
        .eq('id', existing.id).select(COLS).maybeSingle();
      if (error) { toast.error(friendlyError(error.message)); return false; }
      if (!data) { toast.error(T.noPerm); return false; }
      setAssets((p) => p.map((a) => (a.id === existing.id ? (data as DbAsset) : a)));
      toast.success(T.updated(v.name)); return true;
    }
    const { data, error } = await supabase.from('assets')
      .insert({ ...v, regulation, company_id: companyId, created_by: userId }).select(COLS).single();
    if (error) { toast.error(friendlyError(error.message)); return false; }
    setAssets((p) => [...p, data as DbAsset]);
    toast.success(T.added(v.name)); return true;
  };

  const remove = async () => {
    if (!deleting) return;
    setDelBusy(true);
    const { data, error } = await supabase.from('assets').delete().eq('id', deleting.id).select('id');
    setDelBusy(false);
    if (error) return toast.error(friendlyError(error.message));
    if (!data?.length) return toast.error(T.noPerm);
    setAssets((p) => p.filter((a) => a.id !== deleting.id));
    toast.success(T.deleted(deleting.name));
    setDeleting(null);
  };

  const holdPayouts = async () => {
    const ids = flagged.map((a) => a.id);
    const { data, error } = await supabase.from('assets').update({ payout_held: true }).in('id', ids).select('id');
    if (error) return toast.error(friendlyError(error.message));
    if (!data?.length) return toast.error(T.noPerm);
    setAssets((p) => p.map((a) => (ids.includes(a.id) ? { ...a, payout_held: true } : a)));
    toast.success(T.toastHold(ids.length));
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-950">
      <header className="sticky top-0 z-30 bg-slate-900 text-white shadow-lg">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <div className="mr-auto flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-lg bg-amber-400 text-slate-950"><ShieldCheck className="h-7 w-7" /></div>
            <div>
              <p className="text-xl font-black leading-none tracking-tight">ReadyTrack</p>
              <p className="text-sm text-slate-300">{companyName}</p>
            </div>
          </div>
          <div role="group" aria-label={T.lang} className="flex overflow-hidden rounded-lg border-2 border-slate-500">
            {(['en', 'de'] as Lang[]).map((l) => (
              <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}
                className={`min-h-12 min-w-14 px-3 font-black ${lang === l ? 'bg-amber-400 text-slate-950' : 'text-white hover:bg-slate-800'}`}>{l.toUpperCase()}</button>
            ))}
          </div>
          <div className="hidden text-right text-sm md:block"><p className="font-bold">{email}</p><p className="capitalize text-slate-300">{role}</p></div>
          {canDelete && <a href="/audit" className={`${btn} border-2 border-slate-500 text-white hover:bg-slate-800`}><ListChecks className="h-5 w-5" /> {T.auditLog}</a>}
          <SignOutButton variant="dark" />
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-semibold text-slate-700">{T.hello((fullName || '').split(' ')[0] || '')} · {companyName}{city && `, ${city}`}</p>
            <h2 className="text-3xl font-black tracking-tight">{T.title}</h2>
            <p className="text-slate-700">{T.subtitle}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            {canEdit && <button onClick={() => setScanOpen(true)} className={`${btn} bg-slate-900 text-white shadow hover:bg-slate-800`}><ScanLine className="h-5 w-5" /> {T.scan}</button>}
            <button onClick={() => setPassOpen(true)} className={`${btn} bg-amber-400 text-slate-950 shadow hover:bg-amber-300`}><QrCode className="h-5 w-5" /> {T.pass}</button>
            {canEdit
              ? <button onClick={() => setForm({})} className={`${btn} border-2 border-slate-900 bg-white hover:bg-slate-100`}><Plus className="h-5 w-5" /> {T.addAsset}</button>
              : <p className="rounded-lg bg-white px-4 py-3 text-sm font-semibold ring-1 ring-slate-300">{T.readOnly}</p>}
          </div>
        </div>

        {flagged.length > 0 && (
          <section role="alert" className={`rounded-xl border-2 p-5 shadow ${open.length ? 'border-amber-600 bg-amber-100' : 'border-emerald-700 bg-emerald-100'}`}>
            <div className="flex flex-wrap items-center gap-4">
              <div className="min-w-64 flex-1">
                <h3 className="flex items-center gap-2 text-lg font-black"><AlertTriangle className="h-6 w-6" /> {open.length ? T.fwOpen : T.fwHeld}</h3>
                <p className="mt-1 text-slate-900">{T.fwBody(flagged.map((s) => s.name).join(', '))}</p>
                <ul className="mt-2 space-y-1 text-sm font-semibold">
                  {flagged.map((s) => (
                    <li key={s.id}>{s.name}: {s.status === 'EXPIRED' ? T.expiredAgo(Math.abs(daysLeft(s.expiry_date))) : T.left(daysLeft(s.expiry_date))}{s.payout_held && ` · ${T.heldNote}`}</li>
                  ))}
                </ul>
              </div>
              {canEdit && (
                <button onClick={holdPayouts} disabled={!open.length}
                  className={`${btn} ${open.length ? 'bg-slate-900 text-white hover:bg-slate-800' : 'bg-emerald-800 text-white'}`}>
                  {open.length ? T.hold : <><CheckCircle2 className="h-5 w-5" /> {T.held}</>}
                </button>
              )}
            </div>
          </section>
        )}

        <section className="grid gap-4 md:grid-cols-4" aria-label={T.all}>
          <Kpi T={T} title={T.all} sub={T.items(assets.length)} c={counts(rows)} highlight />
          {MAIN.map((k) => {
            const Icon = ICON[k];
            return <Kpi key={k} T={T} title={T.cat[KEY[k]]} sub={REG_LABEL[REG_FOR[k]]} Icon={Icon} c={counts(rows.filter((a) => a.category === k))} />;
          })}
        </section>

        {assets.length === 0 ? (
          <section className="rounded-2xl bg-white p-10 text-center shadow-md ring-1 ring-slate-300">
            <div className="scale-75"><TrafficLight /></div>
            <p className="mx-auto mt-2 max-w-md text-lg font-semibold">{T.noItems}</p>
            {canEdit && <button onClick={() => setForm({})} className={`${btn} mt-5 bg-amber-400 text-slate-950 hover:bg-amber-300`}><Plus className="h-5 w-5" /> {T.addAsset}</button>}
          </section>
        ) : (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <div role="tablist" className="flex flex-wrap gap-2">
                {(['ALL', ...MAIN] as const).map((k) => (
                  <button key={k} role="tab" aria-selected={filter === k} onClick={() => setFilter(k)}
                    className={`${btn} border-2 ${filter === k ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-400 bg-white hover:border-slate-900'}`}>
                    {T.tabs[k === 'ALL' ? 'ALL' : KEY[k]]}
                  </button>
                ))}
              </div>
              <label className="relative ml-auto w-full sm:w-72">
                <span className="sr-only">{T.search}</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-600" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={T.search} className={`${field} pl-10`} />
              </label>
            </div>
            <ul className="space-y-3">
              {visible.length === 0 && <li className="rounded-xl bg-white p-8 text-center font-semibold">{T.empty}</li>}
              {visible.map((a) => {
                const Icon = ICON[a.category]; const d = daysLeft(a.expiry_date);
                return (
                  <li key={a.id} className="flex overflow-hidden rounded-xl bg-white shadow-md ring-1 ring-slate-300">
                    <div className={`w-3 shrink-0 ${STATUS[a.status].bar}`} />
                    <div className="flex flex-1 flex-wrap items-center gap-x-6 gap-y-2 p-4">
                      <Icon className="h-8 w-8 text-slate-800" aria-hidden />
                      <div className="min-w-48 flex-1">
                        <p className="text-lg font-bold">{a.name}</p>
                        <p className="text-sm text-slate-700">{REG_LABEL[a.regulation]} · {T.validUntil} {fmt(a.expiry_date)}</p>
                      </div>
                      <p className="text-sm font-bold text-slate-800">{d < 0 ? T.overdue(Math.abs(d)) : T.left(d)}</p>
                      {a.payout_held && <span className="rounded-full bg-slate-900 px-3 py-1 text-sm font-bold text-white">{T.onHold}</span>}
                      <Badge status={a.status} T={T} />
                      <div className="flex gap-1">
                        {canEdit && <button onClick={() => setForm({ asset: a })} aria-label={`${T.editAsset}: ${a.name}`} className={`${btn} px-0 hover:bg-slate-100`}><Pencil className="h-5 w-5" /></button>}
                        {canDelete && <button onClick={() => setDeleting(a)} aria-label={`${T.deleteAsset}: ${a.name}`} className={`${btn} px-0 text-red-800 hover:bg-red-50`}><Trash2 className="h-5 w-5" /></button>}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        <p className="pb-4 text-center text-sm text-slate-600"><a href="/demo" className="underline">Demo</a></p>
      </main>

      {scanOpen && <ScanModal T={T} fmt={fmt} assets={assets} onClose={() => setScanOpen(false)} onConfirm={(v, existing) => save(v, existing)} />}
      {passOpen && <PassModal T={T} fmt={fmt} assets={rows} companyId={companyId} companyName={companyName} userId={userId} onClose={() => setPassOpen(false)} />}
      {form && <AssetForm T={T} initial={form.asset} onClose={() => setForm(null)} onSave={(v) => save(v, form.asset)} />}
      {deleting && (
        <Modal title={T.deleteQ(deleting.name)} onClose={() => setDeleting(null)} close={T.close}>
          <p className="mb-5 text-slate-800">{T.deleteHint}</p>
          <div className="flex gap-3">
            <button onClick={remove} disabled={delBusy} className={`${btn} flex-1 bg-red-700 text-white hover:bg-red-800 disabled:opacity-60`}>
              {delBusy && <Loader2 className="h-5 w-5 animate-spin" />} {T.deleteAsset}
            </button>
            <button onClick={() => setDeleting(null)} className={`${btn} border-2 border-slate-400 hover:border-slate-900`}>{T.cancel}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
