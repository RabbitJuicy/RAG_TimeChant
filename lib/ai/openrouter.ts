import 'server-only';

export function chatModels() {
  const list = (process.env.AI_CHAT_MODELS ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  if (list.length === 0) throw new Error('AI_CHAT_MODELS is not set');
  return list;
}

export async function chatComplete(model: string, messages: { role: 'system' | 'user'; content: string }[]) {
  const key = process.env.OPENROUTER_API_KEY?.trim();
  if (!key) throw new Error('OPENROUTER_API_KEY is not set');

  const started = Date.now();
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.OPENROUTER_SITE_URL ?? '',
      'X-Title': process.env.OPENROUTER_APP_NAME ?? 'cs-email-system',
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.3,
      response_format: { type: 'json_object' },
      provider: { require_parameters: true, data_collection: 'deny' },
    }),
  });
  const latencyMs = Date.now() - started;
  if (!response.ok) {
    const error = new Error(`Chat failed (${response.status})`);
    (error as Error & { latencyMs?: number }).latencyMs = latencyMs;
    throw error;
  }

  const payload = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const content = payload.choices?.[0]?.message?.content?.trim() ?? '';
  if (!content) {
    const error = new Error('Chat returned an empty reply');
    (error as Error & { latencyMs?: number }).latencyMs = latencyMs;
    throw error;
  }
  return {
    content,
    latencyMs,
    promptTokens: payload.usage?.prompt_tokens ?? null,
    completionTokens: payload.usage?.completion_tokens ?? null,
  };
}
