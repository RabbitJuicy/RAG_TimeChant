import 'server-only';
import { chunkKnowledge } from '@/lib/ai/chunk-knowledge';
import { embeddingModel, embedText } from '@/lib/ai/embed';
import { createAdminClient } from '@/lib/supabase/admin';

const MAX_BYTES = 2 * 1024 * 1024;

export class KnowledgeError extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

function assertSize(text: string) {
  if (Buffer.byteLength(text, 'utf8') > MAX_BYTES) {
    throw new KnowledgeError('too_large', 'Knowledge text must be 2 MB or smaller');
  }
}

export async function listKnowledgeSources() {
  const admin = createAdminClient();
  const { data: sources, error } = await admin
    .from('knowledge_sources')
    .select('id, name, created_at')
    .order('created_at', { ascending: false });
  if (error) throw new KnowledgeError('list_failed', 'Could not load the knowledge base');

  const { data: chunks, error: chunkError } = await admin.from('knowledge_chunks').select('source_id');
  if (chunkError) throw new KnowledgeError('list_failed', 'Could not load the knowledge base');

  const counts = new Map<string, number>();
  for (const chunk of chunks ?? []) {
    const sourceId = chunk.source_id as string;
    counts.set(sourceId, (counts.get(sourceId) ?? 0) + 1);
  }

  return (sources ?? []).map((source) => ({
    id: source.id as string,
    name: source.name as string,
    created_at: source.created_at as string,
    chunks: counts.get(source.id as string) ?? 0,
  }));
}

export async function addKnowledgeSource(input: { name: string; text: string; createdBy: string }) {
  const name = input.name.trim();
  const text = input.text.replace(/^\uFEFF/, '').trim();
  if (!name) throw new KnowledgeError('validation', 'A source name is required');
  if (!text) throw new KnowledgeError('validation', 'The knowledge text is empty');
  assertSize(text);
  if (text.includes('\u0000')) throw new KnowledgeError('validation', 'Only plain text is accepted');

  const chunks = chunkKnowledge(text);
  if (chunks.length === 0) throw new KnowledgeError('validation', 'The knowledge text is empty');

  let model: string;
  let vectors: number[][];
  try {
    model = embeddingModel();
    vectors = [];
    for (const chunk of chunks) vectors.push(await embedText(chunk, 'document'));
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message.includes('OPENROUTER_API_KEY')) {
      throw new KnowledgeError('not_connected', 'OpenRouter is not connected yet');
    }
    throw new KnowledgeError('embed_failed', 'Could not prepare this text for search');
  }

  const admin = createAdminClient();
  const created = await admin
    .from('knowledge_sources')
    .insert({ name, created_by: input.createdBy })
    .select('id')
    .single();
  if (created.error || !created.data) throw new KnowledgeError('save_failed', 'Could not save the source');

  const sourceId = created.data.id as string;
  const inserted = await admin.from('knowledge_chunks').insert(
    chunks.map((content, index) => ({
      source_id: sourceId,
      chunk_index: index,
      content,
      embedding: `[${vectors[index].join(',')}]`,
      embedding_model: model,
    })),
  );
  if (inserted.error) {
    await admin.from('knowledge_sources').delete().eq('id', sourceId);
    throw new KnowledgeError('save_failed', 'Could not save the knowledge chunks');
  }

  return { id: sourceId, name, chunks: chunks.length };
}

export async function deleteKnowledgeSource(sourceId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin.from('knowledge_sources').delete().eq('id', sourceId).select('id');
  if (error) throw new KnowledgeError('delete_failed', 'Could not delete the source');
  if (!data?.length) throw new KnowledgeError('not_found', 'Source not found');
}
