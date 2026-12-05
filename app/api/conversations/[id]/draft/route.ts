import { processInboundMessage } from '@/lib/ai/process-message';
import { apiError, toErrorResponse } from '@/lib/api';
import { requireUser } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requireUser();
    const { id } = await context.params;
    const admin = createAdminClient();
    const { data: message } = await admin
      .from('messages')
      .select('id, body_text')
      .eq('conversation_id', id)
      .eq('direction', 'inbound')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!message?.body_text) return apiError('no_message', 'There is no customer email to answer', 400);

    const result = await processInboundMessage(message.id);
    if (result.status === 'skipped') return apiError('no_message', 'There is no customer email to answer', 400);
    if (result.status === 'sending') return apiError('draft_busy', 'A reply is already sending', 409);
    return Response.json({ draft: result.draft, kept: result.status === 'kept' });
  } catch (error) {
    if (error instanceof Error && 'status' in error) return toErrorResponse(error);
    return apiError('rag_unavailable', 'RAG could not write a draft. Write the reply yourself.', 503);
  }
}
