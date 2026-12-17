import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';
import Dashboard, { type DbAsset } from '@/components/Dashboard';
import SignOutButton from './SignOutButton';

function ErrorCard({ title, message }: { title: string; message: string }) {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 px-4">
      <div className="max-w-md space-y-4 rounded-2xl bg-white p-8 shadow-xl ring-1 ring-slate-300">
        <h1 className="text-2xl font-black">{title}</h1>
        <p role="alert" className="rounded-lg border-2 border-red-700 bg-red-50 p-3 font-semibold text-red-950">{message}</p>
        <SignOutButton />
      </div>
    </main>
  );
}

// Protected home: the real dashboard, loaded from the database (Row-Level Security limits it to your company)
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
  if (error) return <ErrorCard title="Could not load your profile" message={error.message} />;
  if (!profile?.company_id) redirect('/onboarding');

  const company = Array.isArray(profile.companies) ? profile.companies[0] : profile.companies;

  const { data: assets, error: assetsError } = await supabase
    .from('assets')
    .select('id, category, name, regulation, expiry_date, payout_held')
    .order('expiry_date', { ascending: true });
  if (assetsError) return <ErrorCard title="Could not load your equipment" message={assetsError.message} />;

  return (
    <Dashboard
      initialAssets={(assets ?? []) as DbAsset[]}
      companyId={profile.company_id}
      companyName={company?.name ?? ''}
      city={company?.city}
      userId={userId}
      email={data?.claims?.email as string | undefined}
      role={profile.role}
      fullName={profile.full_name ?? ''}
    />
  );
}
