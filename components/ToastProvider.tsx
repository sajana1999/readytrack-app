'use client';

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react';

type Kind = 'success' | 'error' | 'warning' | 'info';
interface ToastItem { id: number; kind: Kind; message: string }
interface ToastApi {
  success: (m: string) => void;
  error: (m: string) => void;
  warning: (m: string) => void;
  info: (m: string) => void;
}

const Ctx = createContext<ToastApi | null>(null);

export function useToast() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useToast must be used inside <ToastProvider>');
  return c;
}

const STYLE: Record<Kind, { box: string; icon: typeof Info }> = {
  success: { box: 'border-emerald-700 bg-emerald-50 text-emerald-950', icon: CheckCircle2 },
  error: { box: 'border-red-700 bg-red-50 text-red-950', icon: XCircle },
  warning: { box: 'border-amber-600 bg-amber-50 text-amber-950', icon: AlertTriangle },
  info: { box: 'border-slate-600 bg-white text-slate-950', icon: Info },
};

export default function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const remove = useCallback((id: number) => setItems((p) => p.filter((t) => t.id !== id)), []);
  const push = useCallback((kind: Kind, message: string) => {
    const id = Date.now() + Math.random();
    setItems((p) => [...p.slice(-3), { id, kind, message }]);
    setTimeout(() => remove(id), kind === 'error' ? 8000 : 4500);
  }, [remove]);

  const api = useMemo<ToastApi>(() => ({
    success: (m) => push('success', m),
    error: (m) => push('error', m),
    warning: (m) => push('warning', m),
    info: (m) => push('info', m),
  }), [push]);

  return (
    <Ctx.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-3 px-4 sm:inset-x-auto sm:bottom-auto sm:right-4 sm:top-4 sm:items-end">
        {items.map((t) => {
          const S = STYLE[t.kind]; const Icon = S.icon;
          return (
            <div key={t.id} role={t.kind === 'error' ? 'alert' : 'status'}
              className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border-2 p-4 shadow-2xl ${S.box}`}>
              <Icon className="mt-0.5 h-6 w-6 shrink-0" aria-hidden />
              <p className="flex-1 font-semibold">{t.message}</p>
              <button onClick={() => remove(t.id)} aria-label="Dismiss"
                className="-m-3 grid h-12 w-12 shrink-0 place-items-center rounded-lg hover:bg-black/10">
                <X className="h-5 w-5" />
              </button>
            </div>
          );
        })}
      </div>
    </Ctx.Provider>
  );
}
