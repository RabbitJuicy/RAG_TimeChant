import { apiError, toErrorResponse } from '@/lib/api';
import { requireUser } from '@/lib/auth';
import { JUNK_KEYWORD_ADDRESS } from '@/lib/email/junk-rules';
import { createAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requireUser();
    const { id } = await context.params;
    const admin = createAdminClient();
    const { data: conversation } = await admin
      .from('conversations')
      .select('id, customer_email, is_promotional')
      .eq('id', id)
      .maybeSingle();
    if (!conversation) return apiError('not_found', 'Conversation not found', 404);

    const address = String(conversation.customer_email ?? '').trim().toLowerCase();
    if (!address || address === JUNK_KEYWORD_ADDRESS) return apiError('validation', 'This address cannot be blocked', 400);
    const { data: mailbox } = await admin.from('mailboxes').select('id').eq('address', address).maybeSingle();
    if (mailbox) return apiError('validation', 'A company mailbox cannot be blocked', 400);

    const { error } = await admin
      .from('conversations')
      .update({
        is_promotional: true,
        status: 'closed',
        closed_at: new Date().toISOString(),
        assigned_to: null,
      })
      .eq('id', id);
    if (error) return apiError('block_failed', 'Could not block this address', 500);
    return Response.json({ ok: true, address });
  } catch (error) {
    return toErrorResponse(error);
  }
}
