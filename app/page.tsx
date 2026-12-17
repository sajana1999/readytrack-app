import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';
import SignOutButton from './SignOutButton';

// Protected home. Step 3 replaces this with the real dashboard.
export default async function Home() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role, company_id, companies(name, city)')
    .eq('id', userId)
    .single();
  if (!profile?.company_id) redirect('/onboarding');

  const company = Array.isArray(profile.companies) ? profile.companies[0] : profile.companies;

  return (
    <main className="mx-auto max-w-2xl space-y-4 px-4 py-10">
      <h1 className="text-3xl font-black">Welcome, {profile.full_name || 'there'}</h1>
      <div className="rounded-xl bg-white p-5 shadow ring-1 ring-slate-300">
        <p><span className="font-bold">Company:</span> {company?.name} {company?.city && `(${company.city})`}</p>
        <p><span className="font-bold">Your role:</span> {profile.role}</p>
      </div>
      <p className="text-slate-700">Login and company setup work. The real dashboard connects here in the next step.</p>
      <div className="flex flex-wrap gap-3">
        <a href="/demo" className="inline-flex min-h-12 items-center rounded-lg bg-amber-400 px-4 font-bold text-slate-950">Open demo dashboard</a>
        <SignOutButton />
      </div>
    </main>
  );
}
