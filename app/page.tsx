import { redirect } from 'next/navigation';
import { Building2, Boxes, ScanLine, QrCode, CheckCircle2, ArrowRight } from 'lucide-react';
import { createClient } from '@/utils/supabase/server';
import AppHeader from '@/components/AppHeader';
import TrafficLight from '@/components/TrafficLight';
import SignOutButton from './SignOutButton';

// Protected home. Step 3B replaces the "get started" part with the real dashboard.
export default async function Home() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect('/login');

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('full_name, role, company_id, companies(name, city)')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-100 px-4">
        <div className="max-w-md space-y-4 rounded-2xl bg-white p-8 shadow-xl ring-1 ring-slate-300">
          <h1 className="text-2xl font-black">Could not load your profile</h1>
          <p role="alert" className="rounded-lg border-2 border-red-700 bg-red-50 p-3 font-semibold text-red-950">{error.message}</p>
          <SignOutButton />
        </div>
      </main>
    );
  }
  if (!profile?.company_id) redirect('/onboarding');

  const company = Array.isArray(profile.companies) ? profile.companies[0] : profile.companies;
  const firstName = (profile.full_name || '').split(' ')[0] || 'there';

  const steps = [
    { icon: Building2, title: 'Company created', text: `${company?.name} is ready.`, done: true },
    { icon: Boxes, title: 'Add your equipment', text: 'Power tools, vans and subcontractors.', done: false },
    { icon: ScanLine, title: 'Scan a sticker', text: 'Photo in, date out, one tap to confirm.', done: false },
    { icon: QrCode, title: 'Create a jobsite pass', text: 'QR proof sheet for inspections.', done: false },
  ];

  return (
    <div className="min-h-screen bg-slate-100 text-slate-950">
      <AppHeader company={company?.name ?? ''} email={data?.claims?.email as string | undefined} role={profile.role} />
      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8">
        <section className="rt-fade-up relative overflow-hidden rounded-3xl bg-slate-900 p-8 text-white shadow-xl sm:p-10">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-amber-400/15 blur-3xl" />
          <div className="relative grid items-center gap-8 md:grid-cols-[1fr_auto]">
            <div className="space-y-4">
              <span className="inline-block rounded-full bg-amber-400 px-3 py-1 text-sm font-black text-slate-950">Welcome to ReadyTrack</span>
              <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Hello, {firstName}.</h1>
              <p className="max-w-xl text-lg text-slate-300">
                {company?.name}{company?.city && `, ${company.city}`} is set up. Next: add your equipment and watch the traffic light turn green.
              </p>
              <a href="/demo" className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-amber-400 px-5 font-bold text-slate-950 transition hover:bg-amber-300 active:scale-[0.97]">
                Try the demo dashboard <ArrowRight className="h-5 w-5" />
              </a>
            </div>
            <TrafficLight />
          </div>
        </section>

        <section>
          <h2 className="mb-4 text-2xl font-black">Get started</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <div key={s.title} style={{ animationDelay: `${0.15 + i * 0.12}s` }}
                className="rt-fade-up flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-md ring-1 ring-slate-300 transition hover:-translate-y-1 hover:shadow-xl">
                <div className="flex items-center justify-between">
                  <span className={`grid h-12 w-12 place-items-center rounded-xl ${s.done ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-100 text-slate-800'}`}>
                    <s.icon className="h-6 w-6" />
                  </span>
                  {s.done
                    ? <span className="inline-flex items-center gap-1 rounded-full border-2 border-emerald-700 bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-950"><CheckCircle2 className="h-4 w-4" /> Done</span>
                    : <span className="rounded-full border-2 border-slate-400 px-3 py-1 text-sm font-bold text-slate-700">Coming next</span>}
                </div>
                <p className="text-lg font-black">{s.title}</p>
                <p className="text-slate-700">{s.text}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
