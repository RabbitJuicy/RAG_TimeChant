import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';

type Chunk = { content: string; source_name: string };

function models() {
  return (process.env.AI_CHAT_MODELS ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

async function openrouter(path: string, body: Record<string, unknown>) {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return null;
  const response = await fetch(`https://openrouter.ai/api/v1/${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.OPENROUTER_SITE_URL ?? '',
      'X-Title': process.env.OPENROUTER_APP_NAME ?? 'cs-email-system',
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) return null;
  return response.json() as Promise<Record<string, unknown>>;
}

async function knowledgeFor(question: string) {
  const embedded = await openrouter('embeddings', {
    model: process.env.AI_EMBEDDING_MODEL || 'qwen/qwen3-embedding-8b',
    input: question.slice(0, 2000),
  });
  const vector = (embedded?.data as { embedding?: number[] }[] | undefined)?.[0]?.embedding;
  if (!vector || vector.length !== Number(process.env.AI_EMBEDDING_DIM || 1024)) return [];
  const admin = createAdminClient();
  const { data } = await admin.rpc('match_knowledge_chunks', {
    query_embedding: vector,
    match_count: 5,
    match_threshold: 0.5,
  });
  return (data ?? []) as Chunk[];
}

export async function createRagDraft(input: { subject: string; customerText: string }) {
  if (!process.env.OPENROUTER_API_KEY) return { ok: false as const, reason: 'RAG is not connected yet. Write the reply yourself.' };
  const chunks = await knowledgeFor(`${input.subject}\n${input.customerText}`);
  const excerpts = chunks.map((chunk) => `${chunk.source_name}: ${chunk.content}`).join('\n\n') || 'No knowledge base excerpts.';
  for (const model of models()) {
    const result = await openrouter('chat/completions', {
      model,
      temperature: 0.3,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'You are the TimeChant RAG customer service assistant. Reply in English. Use only the knowledge excerpts. If a fact is missing, write [Need to confirm] and do not invent it. Output JSON with a draft_reply string.',
        },
        {
          role: 'user',
          content: `Subject: ${input.subject}\n\nCustomer:\n${input.customerText.slice(0, 4000)}\n\nKnowledge:\n${excerpts}`,
        },
      ],
    });
    const content = (result?.choices as { message?: { content?: string } }[] | undefined)?.[0]?.message?.content;
    if (!content) continue;
    try {
      const parsed = JSON.parse(content) as { draft_reply?: string };
      if (parsed.draft_reply?.trim()) return { ok: true as const, draft: parsed.draft_reply.trim() };
    } catch {
      continue;
    }
  }
  return { ok: false as const, reason: 'RAG could not write a draft. Write the reply yourself.' };
}
