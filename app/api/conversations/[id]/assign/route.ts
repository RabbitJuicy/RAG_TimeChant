import { z } from 'zod';
import { apiError, toErrorResponse } from '@/lib/api';
import { requireUser } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

const AssignSchema = z.object({
  staff_id: z.string().uuid(),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const profile = await requireUser();
    const { id } = await context.params;
    const input = AssignSchema.parse(await request.json());
    const admin = createAdminClient();

    const { data: conversation } = await admin
      .from('conversations')
      .select('id, status, assigned_to')
      .eq('id', id)
      .maybeSingle();
    if (!conversation) return apiError('not_found', 'Conversation not found', 404);
    if (conversation.status === 'in_progress' && conversation.assigned_to && conversation.assigned_to !== profile.id && profile.role !== 'admin') {
      return apiError('forbidden', 'Someone else is handling this email', 403);
    }

    const { data: staff } = await admin
      .from('profiles')
      .select('id, display_name')
      .eq('id', input.staff_id)
      .eq('is_active', true)
      .maybeSingle();
    if (!staff) return apiError('staff_not_found', 'Choose an active staff member', 400);

    const { error } = await admin
      .from('conversations')
      .update({ status: 'in_progress', assigned_to: staff.id })
      .eq('id', id);
    if (error) return apiError('assign_failed', 'Could not assign this email', 500);

    await admin.from('activity_logs').insert({
      conversation_id: id,
      actor_id: profile.id,
      action: conversation.assigned_to ? 'reassigned' : 'claimed',
      detail: { assigned_to: staff.id },
    });

    return Response.json({ ok: true, assignee: staff.display_name });
  } catch (error) {
    return toErrorResponse(error);
  }
}
