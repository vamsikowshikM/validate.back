import { NextResponse } from 'next/server';
import { createSessionClient } from '@/lib/supabaseServer';
import { CORS_HEADERS } from '@/lib/constants';

/**
 * Ensures the requester has a valid, authenticated Supabase session.
 * Used at the top of protected API routes.
 *
 * @returns The authenticated user, or an unauthorized NextResponse
 */
export async function requireAuth() {
  const supabase = await createSessionClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: 'Unauthorized access. Please specify valid session cookies.' },
        { status: 401, headers: CORS_HEADERS }
      ),
    };
  }

  return { user, errorResponse: null };
}
