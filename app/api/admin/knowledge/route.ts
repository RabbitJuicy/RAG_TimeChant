import { z } from 'zod';
import { apiError, toErrorResponse } from '@/lib/api';
import { KnowledgeError, addKnowledgeSource, listKnowledgeSources } from '@/lib/ai/knowledge';
import { requireAdmin } from '@/lib/auth';

const MAX_BYTES = 2 * 1024 * 1024;

const PasteSchema = z.object({
  name: z.string().trim().min(1).max(120),
  text: z.string().min(1),
});

function knowledgeError(error: KnowledgeError) {
  const status = error.code === 'not_found' ? 404 : error.code === 'not_connected' || error.code === 'embed_failed' ? 503 : 400;
  return apiError(error.code, error.message, status);
}

async function textFromUpload(request: Request) {
  const form = await request.formData();
  const name = String(form.get('name') ?? '');
  const pasted = form.get('text');
  const file = form.get('file');
  if (file instanceof File && file.size > 0) {
    const filename = file.name.toLowerCase();
    if (!filename.endsWith('.txt') && !filename.endsWith('.md')) {
      throw new KnowledgeError('validation', 'Upload a .txt or .md file');
    }
    if (file.size > MAX_BYTES) throw new KnowledgeError('too_large', 'Knowledge text must be 2 MB or smaller');
    return { name, text: await file.text() };
  }
  if (typeof pasted === 'string') return { name, text: pasted };
  throw new KnowledgeError('validation', 'Paste text or upload a .txt or .md file');
}

export async function GET() {
  try {
    await requireAdmin();
    const sources = await listKnowledgeSources();
    return Response.json({ sources });
  } catch (error) {
    if (error instanceof KnowledgeError) return knowledgeError(error);
    return toErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const contentType = request.headers.get('content-type') ?? '';
    const input = contentType.includes('multipart/form-data')
      ? PasteSchema.parse(await textFromUpload(request))
      : PasteSchema.parse(await request.json());
    const source = await addKnowledgeSource({ name: input.name, text: input.text, createdBy: admin.id });
    return Response.json(source, { status: 201 });
  } catch (error) {
    if (error instanceof KnowledgeError) return knowledgeError(error);
    return toErrorResponse(error);
  }
}
