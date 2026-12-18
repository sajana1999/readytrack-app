'use client';

import { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Clock, Copy, Printer, Loader2, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { friendlyError } from '@/utils/errors';
import type { ComplianceStatus } from '@/utils/complianceEngine';
import type { Dict } from '@/utils/i18n';
import type { DbAsset } from '@/components/Dashboard';
import { useToast } from '@/components/ToastProvider';
import Modal from '@/components/Modal';

const BADGE = {
  VALID: { cls: 'bg-emerald-100 text-emerald-950 border-emerald-700', icon: CheckCircle2 },
  EXPIRING_SOON: { cls: 'bg-amber-100 text-amber-950 border-amber-600', icon: AlertTriangle },
  EXPIRED: { cls: 'bg-red-100 text-red-950 border-red-700', icon: XCircle },
} as const;
const GROUPS = [['tool', 'TOOL', 'DGUV V3'], ['van', 'VAN', 'UVV / DGUV 70'], ['subcontractor', 'SUB', '§ 48b EStG']] as const;
const btn = 'min-h-12 min-w-12 inline-flex items-center justify-center gap-2 rounded-lg px-4 font-bold transition active:scale-[0.97] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sky-500';

export default function PassModal({ T, fmt, assets, companyId, companyName, userId, onClose }: {
  T: Dict; fmt: (d: string) => string; assets: (DbAsset & { status: ComplianceStatus })[];
  companyId: string; companyName: string; userId: string; onClose: () => void;
}) {
  const toast = useToast();
  const [pass, setPass] = useState<{ token: string; created_at: string; expires_at: string } | null>(null);
  const [url, setUrl] = useState('');
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    createClient().from('site_passes').insert({ company_id: companyId, created_by: userId })
      .select('token, created_at, expires_at').single()
      .then(({ data, error }) => {
        if (error || !data) { toast.error(friendlyError(error?.message)); onClose(); return; }
        setUrl(`${window.location.origin}/verify/${data.token}`);
        setPass(data);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const copy = async () => {
    try { await navigator.clipboard.writeText(url); toast.success(T.copied); }
    catch { toast.error(friendlyError('failed to fetch')); }
  };
  const open = assets.filter((a) => a.status !== 'VALID').length;

  return (
    <Modal title={T.passTitle} onClose={onClose} close={T.close} wide>
      {!pass ? (
        <p className="flex items-center justify-center gap-2 py-10 font-bold"><Loader2 className="h-5 w-5 animate-spin" /> {T.passCreating}</p>
      ) : (
        <div id="pass-sheet" className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b-4 border-slate-900 pb-4">
            <div>
              <p className="text-2xl font-black">{companyName}</p>
              <p className="font-semibold text-slate-700">{T.passSub}</p>
              <p className="mt-2 flex items-center gap-2 text-sm font-bold"><Clock className="h-4 w-4" /> {T.verified} {new Date(pass.created_at).toLocaleString(T.locale)} · {T.ref} {pass.token.slice(0, 8).toUpperCase()}</p>
              <p className={`mt-2 inline-block rounded-full border-2 px-3 py-1 text-sm font-black ${open ? BADGE.EXPIRED.cls : BADGE.VALID.cls}`}>{open ? T.needAction(open) : T.allOk}</p>
              <p className="mt-2 text-xs text-slate-700">{T.passValid}</p>
            </div>
            <div className="rounded-lg bg-white p-2 ring-2 ring-slate-900"><QRCodeSVG value={url} size={150} level="M" title={T.qrLabel} /></div>
          </div>
          {GROUPS.map(([cat, key, reg]) => (
            <div key={cat}>
              <h3 className="mb-2 font-black">{T.cat[key]} ({reg})</h3>
              <ul className="space-y-1">
                {assets.filter((a) => a.category === cat).map((a) => {
                  const B = BADGE[a.status]; const Icon = B.icon;
                  return (
                    <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 ring-1 ring-slate-300">
                      <span className="font-semibold">{a.name} <span className="text-sm font-normal text-slate-700">{T.validUntil} {fmt(a.expiry_date)}</span></span>
                      <span className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-sm font-bold ${B.cls}`}><Icon className="h-4 w-4" /> {T.status[a.status]}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          <p className="break-all text-xs text-slate-700">{url}</p>
          <div className="flex flex-wrap gap-3 print:hidden">
            <button onClick={() => window.print()} className={`${btn} flex-1 bg-slate-900 text-white hover:bg-slate-800`}><Printer className="h-5 w-5" /> {T.printPdf}</button>
            <button onClick={copy} className={`${btn} border-2 border-slate-800 hover:bg-slate-100`}><Copy className="h-5 w-5" /> {T.copyLink}</button>
          </div>
        </div>
      )}
    </Modal>
  );
}
