import { createRagDraft } from '@/lib/ai/draft-reply';
import { apiError, toErrorResponse } from '@/lib/api';
import { requireUser } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requireUser();
    const { id } = await context.params;
    const admin = createAdminClient();
    const { data: existing } = await admin
      .from('drafts')
      .select('body, edited_by_human')
      .eq('conversation_id', id)
      .eq('status', 'pending')
      .maybeSingle();
    if (existing?.edited_by_human) return Response.json({ draft: existing.body, kept: true });

    const { data: message } = await admin
      .from('messages')
      .select('subject, body_text')
      .eq('conversation_id', id)
      .eq('direction', 'inbound')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!message?.body_text) return apiError('no_message', 'There is no customer email to answer', 400);

    const result = await createRagDraft({ subject: message.subject, customerText: message.body_text });
    if (!result.ok) return apiError('rag_unavailable', result.reason, 503);

    if (existing) {
      await admin.from('drafts').update({ status: 'discarded' }).eq('conversation_id', id).eq('status', 'pending');
    }
    const { error } = await admin.from('drafts').insert({
      conversation_id: id,
      body: result.draft,
      status: 'pending',
      is_ai_generated: true,
      edited_by_human: false,
    });
    if (error) return apiError('draft_failed', 'Could not save the draft', 500);
    return Response.json({ draft: result.draft });
  } catch (error) {
    return toErrorResponse(error);
  }
}
