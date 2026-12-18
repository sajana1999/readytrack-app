import { redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { createClient } from '@/utils/supabase/server';
import AppHeader from '@/components/AppHeader';


type Entry = { id: number; user_id: string | null; action: string; entity: string; details: { name?: string; expiry_date?: string; payout_held?: boolean } | null; created_at: string };
const ACTION: Record<string, { label: string; cls: string }> = {
  insert: { label: 'Added', cls: 'bg-emerald-100 text-emerald-950 border-emerald-700' },
  update: { label: 'Changed', cls: 'bg-amber-100 text-amber-950 border-amber-600' },
  delete: { label: 'Deleted', cls: 'bg-red-100 text-red-950 border-red-700' },
};

// Audit log: only owners and admins (enforced by the database, not just by this page)
export default async function AuditPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('role, company_id, companies(name)').eq('id', userId).maybeSingle();
  if (!profile?.company_id) redirect('/onboarding');
  if (profile.role !== 'owner' && profile.role !== 'admin') redirect('/');
  const company = Array.isArray(profile.companies) ? profile.companies[0] : profile.companies;

  const { data: log, error } = await supabase.from('audit_log')
    .select('id, user_id, action, entity, details, created_at').order('id', { ascending: false }).limit(100);
  const { data: people } = await supabase.from('profiles').select('id, full_name');
  const names = new Map((people ?? []).map((p) => [p.id as string, (p.full_name as string) || 'Unknown']));

  return (
    <div className="min-h-screen bg-slate-100 text-slate-950">
      <AppHeader company={company?.name ?? ''} email={data?.claims?.email as string | undefined} role={profile.role} />
      <main className="mx-auto max-w-4xl space-y-4 px-4 py-6">
        <a href="/" className="inline-flex min-h-12 items-center gap-2 font-bold underline"><ArrowLeft className="h-5 w-5" /> Dashboard</a>
        <div>
          <h1 className="text-3xl font-black tracking-tight">Audit log</h1>
          <p className="text-slate-700">Every change to your equipment list, with time and person. Entries cannot be edited or deleted.</p>
        </div>
        {error && <p role="alert" className="rounded-lg border-2 border-red-700 bg-red-50 p-3 font-semibold text-red-950">{error.message}</p>}
        {!error && !log?.length && <p className="rounded-xl bg-white p-8 text-center font-semibold shadow ring-1 ring-slate-300">No entries yet.</p>}
        <ul className="space-y-2">
          {(log as Entry[] | null)?.map((e) => {
            const A = ACTION[e.action] ?? { label: e.action, cls: 'bg-slate-100 border-slate-500' };
            return (
              <li key={e.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-white p-4 shadow ring-1 ring-slate-300">
                <span className={`rounded-full border-2 px-3 py-1 text-sm font-bold ${A.cls}`}>{A.label}</span>
                <div className="min-w-48 flex-1">
                  <p className="font-bold">{e.details?.name ?? e.entity}</p>
                  <p className="text-sm text-slate-700">
                    {e.details?.expiry_date && `Expiry ${new Date(e.details.expiry_date).toLocaleDateString('de-DE')}`}
                    {e.details?.payout_held ? ' · payout on hold' : ''}
                  </p>
                </div>
                <p className="text-sm text-slate-700">{e.user_id ? names.get(e.user_id) ?? 'Unknown' : 'System'} · {new Date(e.created_at).toLocaleString('de-DE', { timeZone: 'Europe/Berlin' })}</p>
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}
