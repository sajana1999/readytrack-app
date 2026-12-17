import { type NextRequest } from 'next/server';
import { updateSession } from '@/utils/supabase/proxy';

// Next.js 16: this file is called "proxy.ts" (it used to be "middleware.ts")
export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
