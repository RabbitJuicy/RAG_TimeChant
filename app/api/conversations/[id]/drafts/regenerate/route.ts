import { processInboundMessage } from '@/lib/ai/process-message';
import { apiError, toErrorResponse } from '@/lib/api';
import { requireUser } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const admin = createAdminClient();
    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count, error } = await admin
      .from('ai_logs')
      .select('id', { count: 'exact', head: true })
      .eq('task', 'regenerate')
      .eq('triggered_by', user.id)
      .gte('created_at', since);
    if (error) return apiError('regenerate_failed', 'Could not check the draft limit', 500);
    if ((count ?? 0) >= 20) return apiError('rate_limited', 'You can regenerate 20 drafts each hour', 429);

    const { data: message } = await admin
      .from('messages')
      .select('id, body_text')
      .eq('conversation_id', id)
      .eq('direction', 'inbound')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!message?.body_text) return apiError('no_message', 'There is no customer email to answer', 400);

    const result = await processInboundMessage(message.id, { task: 'regenerate', triggeredBy: user.id });
    if (result.status === 'sending') return apiError('draft_busy', 'A reply is already sending', 409);
    if (result.status === 'skipped') return apiError('no_message', 'There is no customer email to answer', 400);
    return Response.json({ draft: result.draft });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message === 'Please sign in' || message === 'Admin access required') return toErrorResponse(error);
    if (error instanceof Error && 'status' in error) return toErrorResponse(error);
    return apiError('rag_unavailable', 'RAG could not write a draft. Write the reply yourself.', 503);
  }
}
