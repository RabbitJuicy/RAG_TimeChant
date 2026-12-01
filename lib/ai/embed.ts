import 'server-only';

const QUERY_INSTRUCT =
  'Instruct: Given a customer email, retrieve relevant company knowledge\nQuery: ';

export function embeddingModel() {
  const model = process.env.AI_EMBEDDING_MODEL?.trim();
  if (!model) throw new Error('AI_EMBEDDING_MODEL is not set');
  return model;
}

function targetDim() {
  const dim = Number(process.env.AI_EMBEDDING_DIM ?? 1024);
  if (!Number.isInteger(dim) || dim < 1) throw new Error('AI_EMBEDDING_DIM is invalid');
  return dim;
}

export async function embedText(text: string, kind: 'query' | 'document') {
  const key = process.env.OPENROUTER_API_KEY?.trim();
  if (!key) throw new Error('OPENROUTER_API_KEY is not set');

  const dim = targetDim();
  const response = await fetch('https://openrouter.ai/api/v1/embeddings', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.OPENROUTER_SITE_URL ?? '',
      'X-Title': process.env.OPENROUTER_APP_NAME ?? 'cs-email-system',
    },
    body: JSON.stringify({
      model: embeddingModel(),
      input: kind === 'query' ? QUERY_INSTRUCT + text : text,
      dimensions: dim,
    }),
  });
  if (!response.ok) throw new Error(`Embedding failed (${response.status})`);

  const payload = (await response.json()) as { data?: { embedding?: number[] }[] };
  let vector = payload.data?.[0]?.embedding;
  if (!vector || vector.length < dim) {
    throw new Error(`Embedding dimension too short: received ${vector?.length ?? 0}, need ${dim}`);
  }
  if (vector.length > dim) vector = vector.slice(0, dim);

  const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
  if (norm === 0) throw new Error('Embedding is all zeros');
  return vector.map((value) => value / norm);
}
