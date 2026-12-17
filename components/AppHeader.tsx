import { ShieldCheck } from 'lucide-react';
import SignOutButton from '@/app/SignOutButton';

export default function AppHeader({ company, email, role }: { company: string; email?: string; role: string }) {
  return (
    <header className="sticky top-0 z-30 bg-slate-900 text-white shadow-lg">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
        <div className="mr-auto flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-lg bg-amber-400 text-slate-950"><ShieldCheck className="h-7 w-7" /></div>
          <div>
            <p className="text-xl font-black leading-none tracking-tight">ReadyTrack</p>
            <p className="text-sm text-slate-300">{company}</p>
          </div>
        </div>
        <div className="hidden text-right text-sm sm:block">
          <p className="font-bold">{email}</p>
          <p className="capitalize text-slate-300">{role}</p>
        </div>
        <SignOutButton variant="dark" />
      </div>
    </header>
  );
}
