import { apiError, toErrorResponse } from '@/lib/api';
import { requireUser } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requireUser();
    const { id } = await context.params;
    const admin = createAdminClient();
    const { data } = await admin.from('attachments').select('filename, storage_path, status').eq('id', id).maybeSingle();
    if (!data?.storage_path || data.status !== 'stored') return apiError('not_found', 'File not found', 404);
    const signed = await admin.storage.from('attachments').createSignedUrl(data.storage_path, 300, { download: data.filename });
    if (signed.error || !signed.data?.signedUrl) return apiError('file_unavailable', 'Could not open the file', 500);
    return Response.redirect(signed.data.signedUrl);
  } catch (error) {
    return toErrorResponse(error);
  }
}
