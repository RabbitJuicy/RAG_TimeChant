import 'server-only';
import type { ZodType } from 'zod';
import { selectWritingModels } from '@/lib/ai/draft-rules';
import { chatComplete, chatModels } from '@/lib/ai/openrouter';
import { createAdminClient } from '@/lib/supabase/admin';

type ChatTask = 'process' | 'regenerate' | 'health';

async function logAttempt(input: {
  task: ChatTask;
  model: string;
  success: boolean;
  errorMessage?: string;
  promptTokens?: number | null;
  completionTokens?: number | null;
  latencyMs?: number;
  messageId?: string;
  triggeredBy?: string;
}) {
  const admin = createAdminClient();
  await admin.from('ai_logs').insert({
    task: input.task,
    model: input.model,
    success: input.success,
    error_message: input.errorMessage?.slice(0, 500) ?? null,
    prompt_tokens: input.promptTokens ?? null,
    completion_tokens: input.completionTokens ?? null,
    latency_ms: input.latencyMs ?? null,
    message_id: input.messageId ?? null,
    triggered_by: input.triggeredBy ?? null,
  });
}

export async function chatWithFallback<T>(input: {
  task: ChatTask;
  messages: { role: 'system' | 'user'; content: string }[];
  schema: ZodType<T>;
  messageId?: string;
  triggeredBy?: string;
  models?: string[];
}) {
  const failures: string[] = [];
  for (const model of input.models ?? selectWritingModels(chatModels())) {
    const started = Date.now();
    try {
      const result = await chatComplete(model, input.messages);
      const parsed = input.schema.parse(JSON.parse(result.content));
      await logAttempt({
        task: input.task,
        model,
        success: true,
        promptTokens: result.promptTokens,
        completionTokens: result.completionTokens,
        latencyMs: result.latencyMs,
        messageId: input.messageId,
        triggeredBy: input.triggeredBy,
      });
      return { model, value: parsed };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Chat failed';
      failures.push(`${model}: ${message}`);
      const latencyMs = (error as { latencyMs?: number }).latencyMs ?? Date.now() - started;
      await logAttempt({
        task: input.task,
        model,
        success: false,
        errorMessage: message,
        latencyMs,
        messageId: input.messageId,
        triggeredBy: input.triggeredBy,
      });
    }
  }
  throw new Error(failures.join('; ') || 'No chat model is configured');
}
