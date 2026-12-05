import 'server-only';
import { z } from 'zod';
import { chatWithFallback } from '@/lib/ai/chat';
import { OFF_TOPIC_REPLY, customerBlock, driveChunks, normalizeCategory, systemPrompt, userPrompt } from '@/lib/ai/draft-rules';
import { embedText } from '@/lib/ai/embed';
import { createAdminClient } from '@/lib/supabase/admin';

const AiOutput = z.object({
  category: z.string(),
  snippet: z.string().max(120),
  draft_reply: z.string().min(1),
  language: z.enum(['zh', 'en', 'other']),
});

type Chunk = { content: string; source_name: string };
type MailRow = {
  from_name: string | null;
  from_address: string;
  subject: string;
  body_text: string | null;
};

function threadText(rows: MailRow[]) {
  let total = 0;
  const parts: string[] = [];
  for (const row of rows) {
    if (total >= 8000) break;
    const body = (row.body_text ?? '').slice(0, 2000);
    const text = body.slice(0, 8000 - total);
    total += text.length;
    const name = row.from_name?.trim() || row.from_address;
    parts.push(`${name} <${row.from_address}>\n${row.subject}\n${text}`);
  }
  return parts.join('\n\n');
}

async function logEmbed(messageId: string, success: boolean, latencyMs: number, errorMessage?: string) {
  const admin = createAdminClient();
  await admin.from('ai_logs').insert({
    task: 'embed_query',
    model: process.env.AI_EMBEDDING_MODEL?.trim() || 'embedding',
    success,
    error_message: errorMessage?.slice(0, 500) ?? null,
    latency_ms: latencyMs,
    message_id: messageId,
  });
}

async function matchingChunks(question: string, messageId: string) {
  const started = Date.now();
  let vector: number[];
  try {
    vector = await embedText(question.slice(0, 2000), 'query');
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Embedding failed';
    await logEmbed(messageId, false, Date.now() - started, message);
    throw error;
  }
  await logEmbed(messageId, true, Date.now() - started);

  const admin = createAdminClient();
  const { data, error } = await admin.rpc('match_knowledge_chunks', {
    query_embedding: `[${vector.join(',')}]`,
    match_count: 5,
    match_threshold: 0.5,
  });
  if (error) throw new Error('Knowledge search failed');
  return (data ?? []) as Chunk[];
}

async function saveDraft(conversationId: string, messageId: string, body: string, task: 'process' | 'regenerate') {
  const admin = createAdminClient();
  const { data: active, error } = await admin
    .from('drafts')
    .select('id, status, body, edited_by_human, is_ai_generated')
    .eq('conversation_id', conversationId)
    .in('status', ['pending', 'sending'])
    .maybeSingle();
  if (error) throw new Error('Could not read the draft');
  if (active?.status === 'sending') return { status: 'sending' as const, draft: active.body as string };
  if (task === 'process' && active && (active.edited_by_human || !active.is_ai_generated)) {
    return { status: 'kept' as const, draft: active.body as string };
  }
  if (active) {
    const discarded = await admin.from('drafts').update({ status: 'discarded' }).eq('id', active.id).eq('status', 'pending');
    if (discarded.error) throw new Error('Could not replace the draft');
  }
  const inserted = await admin.from('drafts').insert({
    conversation_id: conversationId,
    reply_to_message_id: messageId,
    body,
    status: 'pending',
    is_ai_generated: true,
    edited_by_human: false,
    created_by: null,
  });
  if (inserted.error) throw new Error('Could not save the draft');
  return { status: 'drafted' as const, draft: body };
}

export async function processInboundMessage(
  messageId: string,
  options?: { task?: 'process' | 'regenerate'; triggeredBy?: string },
) {
  const task = options?.task ?? 'process';
  const admin = createAdminClient();
  const { data: message, error } = await admin
    .from('messages')
    .select('id, conversation_id, subject, body_text, from_name, from_address')
    .eq('id', messageId)
    .maybeSingle();
  if (error || !message) throw new Error('Message not found');
  if (!message.body_text?.trim()) {
    if (task === 'process') await admin.from('messages').update({ ai_status: 'skipped' }).eq('id', messageId);
    return { status: 'skipped' as const };
  }

  const { data: earlier } = await admin
    .from('messages')
    .select('from_name, from_address, subject, body_text, created_at')
    .eq('conversation_id', message.conversation_id)
    .neq('id', messageId)
    .order('created_at', { ascending: false })
    .limit(5);
  const chunks = driveChunks(await matchingChunks(`${message.subject}\n${message.body_text}`, messageId));
  if (chunks.length === 0) {
    const saved = await saveDraft(message.conversation_id, messageId, OFF_TOPIC_REPLY, task);
    if (task === 'process') {
      await admin.from('conversations').update({ category: '其他' }).eq('id', message.conversation_id).is('category', null);
      await admin.from('conversations').update({ snippet: 'Not related to our product documents.' }).eq('id', message.conversation_id);
      await admin.from('messages').update({ ai_status: 'done' }).eq('id', messageId);
    }
    return { ...saved, matched: 0 };
  }
  const result = await chatWithFallback({
    task,
    messageId,
    triggeredBy: options?.triggeredBy,
    schema: AiOutput,
    messages: [
      { role: 'system', content: systemPrompt() },
      {
        role: 'user',
        content: userPrompt({
          chunks,
          thread: threadText([...(earlier ?? [])].reverse()),
          customer: customerBlock({
            fromName: message.from_name,
            fromAddress: message.from_address,
            subject: message.subject,
            body: message.body_text,
          }),
        }),
      },
    ],
  });

  const saved = await saveDraft(message.conversation_id, messageId, result.value.draft_reply.trim(), task);
  if (task === 'process') {
    const category = normalizeCategory(result.value.category);
    await admin
      .from('conversations')
      .update({ category })
      .eq('id', message.conversation_id)
      .is('category', null);
    await admin.from('conversations').update({ snippet: result.value.snippet }).eq('id', message.conversation_id);
    await admin.from('messages').update({ ai_status: 'done' }).eq('id', messageId);
  }
  return { ...saved, matched: chunks.length };
}
