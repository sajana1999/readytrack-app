'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({ title, onClose, close, children, wide }: {
  title: string; onClose: () => void; close: string; children: React.ReactNode; wide?: boolean;
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 sm:items-center sm:p-4 print:static print:bg-transparent" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className={`max-h-[94vh] w-full overflow-y-auto rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl ${wide ? 'max-w-3xl' : 'max-w-lg'}`}>
        <div className="flex items-center justify-between border-b-2 border-slate-200 px-5 py-3 print:hidden">
          <h2 className="text-xl font-black">{title}</h2>
          <button onClick={onClose} aria-label={close} className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-lg hover:bg-slate-100"><X className="h-6 w-6" /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
