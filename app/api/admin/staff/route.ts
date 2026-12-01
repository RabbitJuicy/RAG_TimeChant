import { z } from 'zod';
import { apiError, toErrorResponse } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

const InviteSchema = z.object({
  email: z.string().trim().email(),
  display_name: z.string().trim().min(1).max(80),
  role: z.enum(['admin', 'staff']),
});

export async function GET() {
  try {
    await requireAdmin();
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('profiles')
      .select('id, email, display_name, role, is_active')
      .order('created_at', { ascending: true });
    if (error) return apiError('staff_list_failed', 'Could not load staff', 500);
    return Response.json({ staff: data ?? [] });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = InviteSchema.parse(await request.json());
    const email = body.email.toLowerCase();
    const admin = createAdminClient();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
    const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
      data: { display_name: body.display_name },
      redirectTo: `${appUrl}/auth/callback?next=/auth/set-password`,
    });
    if (error || !data.user) return apiError('invite_failed', 'Invite failed. Check that this email has no account yet.', 400);

    const { error: updateError } = await admin
      .from('profiles')
      .update({ display_name: body.display_name, role: body.role })
      .eq('id', data.user.id);
    if (updateError) return apiError('invite_profile_failed', 'Account was created, but the role was not saved', 500);

    return Response.json({ id: data.user.id }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
