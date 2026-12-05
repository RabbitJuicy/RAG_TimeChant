import { z } from 'zod';
import { chatComplete, chatModels } from '@/lib/ai/openrouter';
import { embedTextDetailed, embeddingModel } from '@/lib/ai/embed';
import { apiError, toErrorResponse } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const maxDuration = 60;

const HealthReply = z.object({ ok: z.literal(true) });

export async function GET() {
  try {
    const adminUser = await requireAdmin();
    const admin = createAdminClient();
    const chat = [];
    for (const model of chatModels()) {
      const started = Date.now();
      try {
        const result = await chatComplete(model, [
          { role: 'user', content: 'Reply with JSON {"ok":true}' },
        ]);
        HealthReply.parse(JSON.parse(result.content));
        chat.push({ model, ok: true, ms: result.latencyMs });
        await admin.from('ai_logs').insert({
          task: 'health',
          model,
          success: true,
          latency_ms: result.latencyMs,
          prompt_tokens: result.promptTokens,
          completion_tokens: result.completionTokens,
          triggered_by: adminUser.id,
        });
      } catch (error) {
        const ms = Date.now() - started;
        chat.push({ model, ok: false, ms });
        await admin.from('ai_logs').insert({
          task: 'health',
          model,
          success: false,
          error_message: error instanceof Error ? error.message.slice(0, 500) : 'Health check failed',
          latency_ms: ms,
          triggered_by: adminUser.id,
        });
      }
    }

    const embedStarted = Date.now();
    let embedding: { model: string; ok: boolean; ms: number; raw_dim: number | null; final_dim: number | null };
    try {
      const embedded = await embedTextDetailed('health check', 'document');
      const ok = embedded.finalDim === 1024 && embedded.vector.length === 1024;
      embedding = {
        model: embeddingModel(),
        ok,
        ms: Date.now() - embedStarted,
        raw_dim: embedded.rawDim,
        final_dim: embedded.vector.length,
      };
    } catch {
      let model = 'embedding';
      try {
        model = embeddingModel();
      } catch {
        model = 'embedding';
      }
      embedding = { model, ok: false, ms: Date.now() - embedStarted, raw_dim: null, final_dim: null };
    }
    await admin.from('ai_logs').insert({
      task: 'health',
      model: embedding.model,
      success: embedding.ok,
      latency_ms: embedding.ms,
      triggered_by: adminUser.id,
      error_message: embedding.ok ? null : 'Embedding health check failed',
    });

    const [queued, failed, oldest] = await Promise.all([
      admin.from('jobs').select('id', { count: 'exact', head: true }).eq('status', 'queued'),
      admin.from('jobs').select('id', { count: 'exact', head: true }).eq('status', 'failed'),
      admin.from('jobs').select('created_at').eq('status', 'queued').order('created_at', { ascending: true }).limit(1).maybeSingle(),
    ]);
    const oldestAt = oldest.data?.created_at ? new Date(oldest.data.created_at as string).getTime() : Date.now();
    return Response.json({
      chat,
      embedding,
      jobs: {
        queued: queued.count ?? 0,
        failed: failed.count ?? 0,
        oldest_queued_minutes: oldest.data ? Math.max(0, Math.round((Date.now() - oldestAt) / 60000)) : 0,
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'AI_CHAT_MODELS is not set') {
      return apiError('not_configured', 'Chat models are not configured', 503);
    }
    return toErrorResponse(error);
  }
}
