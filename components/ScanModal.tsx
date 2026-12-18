'use client';

import { useRef, useState } from 'react';
import { ScanLine, Loader2, CheckCircle2, Pencil } from 'lucide-react';
import type { Dict } from '@/utils/i18n';
import type { DbAsset } from '@/components/Dashboard';
import Modal from '@/components/Modal';

type Kind = 'tool' | 'van';
const iso = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const btn = 'min-h-12 min-w-12 inline-flex items-center justify-center gap-2 rounded-lg px-4 font-bold transition active:scale-[0.97] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sky-500';
const field = 'h-12 w-full rounded-lg border-2 border-slate-400 bg-white px-3 font-semibold focus:border-slate-900 focus:outline-none';

export default function ScanModal({ T, fmt, assets, onClose, onConfirm }: {
  T: Dict; fmt: (d: string) => string; assets: DbAsset[]; onClose: () => void;
  onConfirm: (v: { name: string; category: Kind; expiry_date: string }, existing?: DbAsset) => Promise<boolean>;
}) {
  const [step, setStep] = useState<'pick' | 'parsing' | 'review'>('pick');
  const [kind, setKind] = useState<Kind>('tool');
  const [source, setSource] = useState('');
  const [sel, setSel] = useState('new');
  const [newName, setNewName] = useState('');
  const [date, setDate] = useState('');
  const [editing, setEditing] = useState(false);
  const [ms, setMs] = useState(0);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const byUrgency = (k: Kind) => assets.filter((a) => a.category === k).sort((a, b) => a.expiry_date.localeCompare(b.expiry_date));
  const candidates = byUrgency(kind);

  const run = (k: Kind, src: string) => {
    setKind(k); setSource(src); setStep('parsing');
    const t0 = performance.now(); const first = byUrgency(k)[0];
    setTimeout(() => {
      setMs(Math.round(performance.now() - t0)); setSel(first?.id ?? 'new'); setNewName(''); setDate(iso(365)); setEditing(false); setStep('review');
    }, 1200);
  };

  const confirm = async () => {
    const existing = candidates.find((a) => a.id === sel);
    const name = existing?.name ?? (newName.trim() || (kind === 'tool' ? 'Scanned tool' : 'Scanned van'));
    setBusy(true);
    const ok = await onConfirm({ name, category: kind, expiry_date: date }, existing);
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <Modal title={T.scanTitle} onClose={onClose} close={T.close}>
      {step === 'pick' && (
        <div className="space-y-3">
          <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden"
            onChange={(e) => e.target.files?.[0] && run('tool', e.target.files[0].name)} />
          <button onClick={() => fileRef.current?.click()} className={`${btn} w-full border-2 border-dashed border-slate-500 py-8 hover:bg-slate-50`}>
            <ScanLine className="h-6 w-6" /> {T.takePhoto}
          </button>
          <p className="text-center text-sm font-semibold text-slate-700">{T.orDemo}</p>
          <button onClick={() => run('tool', T.srcSticker)} className={`${btn} w-full bg-slate-900 text-white hover:bg-slate-800`}>{T.simSticker}</button>
          <button onClick={() => run('van', T.srcTuv)} className={`${btn} w-full bg-slate-900 text-white hover:bg-slate-800`}>{T.simTuv}</button>
          <p className="pt-1 text-center text-xs text-slate-600">{T.simNote}</p>
        </div>
      )}

      {step === 'parsing' && (
        <div className="space-y-4 py-6 text-center">
          <div className="relative mx-auto h-40 w-56 overflow-hidden rounded-lg bg-slate-200 ring-2 ring-slate-400">
            <div className="absolute inset-x-0 h-1 animate-[scan_1.2s_ease-in-out_infinite] bg-amber-500 shadow-[0_0_12px_#f59e0b]" />
            <p className="grid h-full place-items-center px-4 text-sm font-bold text-slate-600">{T.reading}</p>
          </div>
          <p className="flex items-center justify-center gap-2 font-bold"><Loader2 className="h-5 w-5 animate-spin" /> {T.extracting}</p>
          <style>{`@keyframes scan{0%{top:0}50%{top:100%}100%{top:0}}`}</style>
        </div>
      )}

      {step === 'review' && (
        <div className="space-y-4">
          <p className="flex items-center gap-2 text-sm font-bold text-emerald-900"><CheckCircle2 className="h-5 w-5" /> {T.parsed((ms / 1000).toFixed(2), source)}</p>
          <label className="block"><span className="mb-1 block font-bold">{T.pickAsset}</span>
            <select className={field} value={sel} onChange={(e) => setSel(e.target.value)}>
              {candidates.map((a) => <option key={a.id} value={a.id}>{a.name} ({fmt(a.expiry_date)})</option>)}
              <option value="new">{T.newItem}</option>
            </select></label>
          {sel === 'new' && <input className={field} value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={T.nameHint} aria-label={T.fName} />}
          <dl className="divide-y-2 divide-slate-200 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-300">
            <div className="flex justify-between gap-4 py-2"><dt className="font-semibold text-slate-700">{T.regulation}</dt><dd className="font-black">{kind === 'tool' ? 'DGUV V3' : 'UVV / DGUV 70'}</dd></div>
            <div className="flex justify-between gap-4 py-2"><dt className="font-semibold text-slate-700">{T.expiry}</dt><dd className="font-black">{fmt(date)}</dd></div>
          </dl>
          <div className="rounded-xl border-2 border-amber-600 bg-amber-100 p-4">
            <p className="text-lg font-black">{T.confirmQ(fmt(date))}</p>
            <p className="text-sm text-slate-900">{T.confirmHint}</p>
            {editing && <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label={T.dateLabel} className={`${field} mt-3`} />}
            <div className="mt-4 flex flex-wrap gap-3">
              <button onClick={confirm} disabled={busy || !date} className={`${btn} flex-1 bg-emerald-800 py-4 text-lg text-white hover:bg-emerald-700 disabled:opacity-60`}>
                {busy ? <Loader2 className="h-6 w-6 animate-spin" /> : <CheckCircle2 className="h-6 w-6" />} {T.confirm}
              </button>
              <button onClick={() => setEditing((e) => !e)} className={`${btn} border-2 border-slate-800 bg-white hover:bg-slate-100`}><Pencil className="h-5 w-5" /> {T.edit}</button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
