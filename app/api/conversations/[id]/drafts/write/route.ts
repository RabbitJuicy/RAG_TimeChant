import { z } from 'zod';
import { chatWithFallback } from '@/lib/ai/chat';
import { OFF_TOPIC_REPLY, customerBlock, driveChunks, improvePrompt } from '@/lib/ai/draft-rules';
import { embedText } from '@/lib/ai/embed';
import { apiError, toErrorResponse } from '@/lib/api';
import { requireUser } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const maxDuration = 60;

const Body = z.object({
  instruction: z.string().trim().min(1).max(500),
  draft: z.string().max(8000),
});

const ImproveOutput = z.object({
  text: z.string().trim().min(1).max(4000),
  mode: z.enum(['append', 'replace']),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const parsed = Body.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return apiError('validation', 'Write what you want to change', 400);

    const admin = createAdminClient();
    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count, error: countError } = await admin
      .from('ai_logs')
      .select('id', { count: 'exact', head: true })
      .eq('task', 'regenerate')
      .eq('triggered_by', user.id)
      .gte('created_at', since);
    if (countError) return apiError('write_failed', 'Could not check the draft limit', 500);
    if ((count ?? 0) >= 20) return apiError('rate_limited', 'You can rewrite 20 drafts each hour', 429);

    const { data: message } = await admin
      .from('messages')
      .select('id, subject, body_text, from_name, from_address')
      .eq('conversation_id', id)
      .eq('direction', 'inbound')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!message?.body_text) return apiError('no_message', 'There is no customer email to answer', 400);

    const { data: earlier } = await admin
      .from('messages')
      .select('from_name, from_address, subject, body_text, created_at')
      .eq('conversation_id', id)
      .neq('id', message.id)
      .order('created_at', { ascending: false })
      .limit(5);

    const started = Date.now();
    let vector: number[];
    try {
      vector = await embedText(`${message.subject}\n${message.body_text}`.slice(0, 2000), 'query');
    } catch {
      return apiError('rag_unavailable', 'RAG could not read the product documents. Edit the draft yourself.', 503);
    }
    await admin.from('ai_logs').insert({
      task: 'embed_query',
      model: 'qwen/qwen3-embedding-8b',
      success: true,
      latency_ms: Date.now() - started,
      message_id: message.id,
      triggered_by: user.id,
    });
    const matched = await admin.rpc('match_knowledge_chunks', {
      query_embedding: `[${vector.join(',')}]`,
      match_count: 5,
      match_threshold: 0.5,
    });
    if (matched.error) return apiError('rag_unavailable', 'RAG could not read the product documents. Edit the draft yourself.', 503);
    const chunks = driveChunks((matched.data ?? []) as { content: string; source_name: string }[]);
    if (chunks.length === 0) return Response.json({ text: OFF_TOPIC_REPLY, mode: 'replace' });

    const thread = [...(earlier ?? [])]
      .reverse()
      .map((row) => {
        const name = row.from_name?.trim() || row.from_address;
        return `${name} <${row.from_address}>\n${row.subject}\n${(row.body_text ?? '').slice(0, 2000)}`;
      })
      .join('\n\n');

    const result = await chatWithFallback({
      task: 'regenerate',
      messageId: message.id,
      triggeredBy: user.id,
      schema: ImproveOutput,
      messages: [
        {
          role: 'user',
          content: improvePrompt({
            instruction: parsed.data.instruction,
            draft: parsed.data.draft,
            thread,
            customer: customerBlock({
              fromName: message.from_name,
              fromAddress: message.from_address,
              subject: message.subject,
              body: message.body_text,
            }),
            chunks,
          }),
        },
      ],
    });
    return Response.json({ text: result.value.text, mode: result.value.mode });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message === 'Please sign in' || message === 'Admin access required') return toErrorResponse(error);
    if (error instanceof Error && 'status' in error) return toErrorResponse(error);
    return apiError('rag_unavailable', 'RAG could not rewrite the draft. Edit it yourself.', 503);
  }
}
