// Turns technical error messages into short, friendly sentences for the pop-ups.
export function friendlyError(raw?: string | null): string {
  const m = (raw ?? '').toLowerCase();
  if (!m) return 'Something went wrong. Please try again.';
  if (m.includes('invalid login credentials')) return 'E-mail or password is incorrect.';
  if (m.includes('email not confirmed')) return 'Please confirm your e-mail first. Check your inbox.';
  if (m.includes('already registered') || m.includes('already been registered')) return 'This e-mail already has an account. Try logging in.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Too many attempts. Please wait a minute and try again.';
  if (m.includes('failed to fetch') || m.includes('network')) return 'No connection to the server. Check your internet and try again.';
  if (m.includes('invalid path specified')) return 'The app is not connected correctly (check NEXT_PUBLIC_SUPABASE_URL).';
  if (m.includes('invalid api key')) return 'The app is not connected correctly (check the Supabase key).';
  if (m.includes('password should be') || m.includes('weak')) return 'Please choose a stronger password (at least 8 characters).';
  if (m.includes('permission denied') || m.includes('row-level security')) return 'You do not have permission to do that.';
  if (m.includes('already in a company')) return 'Your account already belongs to a company.';
  return raw as string;
}
