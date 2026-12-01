import { z } from 'zod';
import { apiError, toErrorResponse } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

const PatchSchema = z
  .object({
    role: z.enum(['admin', 'staff']).optional(),
    is_active: z.boolean().optional(),
  })
  .refine((value) => value.role !== undefined || value.is_active !== undefined);

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await requireAdmin();
    const { id } = await context.params;
    const body = PatchSchema.parse(await request.json());
    if (id === actor.id && body.is_active === false) {
      return apiError('cannot_disable_self', 'You cannot disable yourself', 400);
    }

    const admin = createAdminClient();
    const { data: target, error } = await admin
      .from('profiles')
      .select('id, role, is_active')
      .eq('id', id)
      .single();
    if (error || !target) return apiError('not_found', 'Staff member not found', 404);

    const removesAdmin =
      target.role === 'admin' && target.is_active && (body.role === 'staff' || body.is_active === false);
    if (removesAdmin) {
      const { count } = await admin
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('role', 'admin')
        .eq('is_active', true);
      if ((count ?? 0) <= 1) return apiError('last_admin', 'Cannot remove the last admin', 400);
    }

    if (body.is_active === false) {
      const { error: profileError } = await admin.from('profiles').update({ is_active: false }).eq('id', id);
      if (profileError) return apiError('update_failed', 'Could not disable this account', 500);
      const { error: banError } = await admin.auth.admin.updateUserById(id, { ban_duration: '876000h' });
      if (banError) return apiError('ban_failed', 'Could not block sign-in', 500);

      const { data: conversations } = await admin
        .from('conversations')
        .select('id')
        .eq('assigned_to', id)
        .eq('status', 'in_progress');
      const ids = (conversations ?? []).map((row) => row.id as string);
      if (ids.length > 0) {
        await admin
          .from('conversations')
          .update({ status: 'unassigned', assigned_to: null })
          .in('id', ids);
        await admin.from('activity_logs').insert(
          ids.map((conversationId) => ({
            conversation_id: conversationId,
            actor_id: actor.id,
            action: 'released',
            detail: { reason: 'staff_deactivated' },
          })),
        );
      }
    }

    if (body.is_active === true) {
      const { error: profileError } = await admin.from('profiles').update({ is_active: true }).eq('id', id);
      if (profileError) return apiError('update_failed', 'Could not enable this account', 500);
      const { error: banError } = await admin.auth.admin.updateUserById(id, { ban_duration: 'none' });
      if (banError) return apiError('unban_failed', 'Could not restore sign-in', 500);
    }

    if (body.role) {
      const { error: roleError } = await admin.from('profiles').update({ role: body.role }).eq('id', id);
      if (roleError) return apiError('update_failed', 'Could not change the role', 500);
    }

    return Response.json({ ok: true });
  } catch (error) {
    return toErrorResponse(error);
  }
}
