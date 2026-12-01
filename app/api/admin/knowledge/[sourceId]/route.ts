import { z } from 'zod';
import { apiError, toErrorResponse } from '@/lib/api';
import { KnowledgeError, deleteKnowledgeSource } from '@/lib/ai/knowledge';
import { requireAdmin } from '@/lib/auth';

export async function DELETE(_request: Request, context: { params: Promise<{ sourceId: string }> }) {
  try {
    await requireAdmin();
    const { sourceId } = await context.params;
    const parsed = z.string().uuid().safeParse(sourceId);
    if (!parsed.success) return apiError('validation', 'Invalid input', 400);
    await deleteKnowledgeSource(parsed.data);
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof KnowledgeError) {
      const status = error.code === 'not_found' ? 404 : 400;
      return apiError(error.code, error.message, status);
    }
    return toErrorResponse(error);
  }
}
