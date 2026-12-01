import { redirect } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import type { Profile } from '@/lib/types';

export class AuthError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function requireUser(): Promise<Profile> {
  const supabase = await createClient();
  if (!supabase) throw new AuthError(503, 'not_configured', 'Supabase is not configured');

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new AuthError(401, 'unauthorized', 'Please sign in');

  const admin = createAdminClient();
  const { data, error } = await admin
    .from('profiles')
    .select('id, email, display_name, role, is_active, notify_new_conversation, notify_customer_reply')
    .eq('id', user.id)
    .single();

  if (error || !data) throw new AuthError(403, 'no_profile', 'Account not found');
  if (!data.is_active) throw new AuthError(403, 'inactive', 'Account is disabled');
  return data as Profile;
}

export async function requireAdmin() {
  const profile = await requireUser();
  if (profile.role !== 'admin') throw new AuthError(403, 'forbidden', 'Admin access required');
  return profile;
}

export async function requirePageUser() {
  try {
    return await requireUser();
  } catch (error) {
    if (error instanceof AuthError && error.code === 'inactive') {
      redirect('/login?error=inactive');
    }
    if (error instanceof AuthError && (error.status === 401 || error.status === 503)) {
      redirect('/login');
    }
    throw error;
  }
}
