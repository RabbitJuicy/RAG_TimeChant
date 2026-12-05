import 'server-only';

const QUERY_INSTRUCT =
  'Instruct: Given a customer email, retrieve relevant company knowledge\nQuery: ';

const RAG_EMBEDDING_MODEL = 'qwen/qwen3-embedding-8b';

export function embeddingModel() {
  const model = process.env.AI_EMBEDDING_MODEL?.trim();
  if (model !== RAG_EMBEDDING_MODEL) {
    throw new Error('RAG search must use qwen/qwen3-embedding-8b');
  }
  return model;
}

function targetDim() {
  const dim = Number(process.env.AI_EMBEDDING_DIM ?? 1024);
  if (!Number.isInteger(dim) || dim < 1) throw new Error('AI_EMBEDDING_DIM is invalid');
  return dim;
}

export async function embedText(text: string, kind: 'query' | 'document') {
  const embedded = await embedTextDetailed(text, kind);
  return embedded.vector;
}

export async function embedTextDetailed(text: string, kind: 'query' | 'document') {
  const key = process.env.OPENROUTER_API_KEY?.trim();
  if (!key) throw new Error('OPENROUTER_API_KEY is not set');

  const dim = targetDim();
  const body = JSON.stringify({
    model: embeddingModel(),
    input: kind === 'query' ? QUERY_INSTRUCT + text : text,
    dimensions: dim,
  });
  let response: Response | null = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    response = await fetch('https://openrouter.ai/api/v1/embeddings', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.OPENROUTER_SITE_URL ?? '',
        'X-Title': process.env.OPENROUTER_APP_NAME ?? 'cs-email-system',
      },
      body,
    });
    if (response.ok || (response.status !== 429 && response.status !== 503)) break;
    await new Promise((resolve) => setTimeout(resolve, [2000, 5000, 10000][attempt] ?? 10000));
  }
  if (!response?.ok) throw new Error(`Embedding failed (${response?.status ?? 0})`);

  const payload = (await response.json()) as { data?: { embedding?: number[] }[] };
  const raw = payload.data?.[0]?.embedding;
  if (!raw || raw.length < dim) {
    throw new Error(`Embedding dimension too short: received ${raw?.length ?? 0}, need ${dim}`);
  }
  const vector = raw.length > dim ? raw.slice(0, dim) : raw;

  const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
  if (norm === 0) throw new Error('Embedding is all zeros');
  return { vector: vector.map((value) => value / norm), rawDim: raw.length, finalDim: dim };
}
