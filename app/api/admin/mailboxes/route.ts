import { z } from 'zod';
import { apiError, toErrorResponse } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

const AddressSchema = z.string().trim().email().transform((value) => value.toLowerCase());

const CreateSchema = z.object({
  address: AddressSchema,
  display_name: z.string().trim().min(1).max(80),
  signature: z.string().trim().max(2000).default(''),
  is_default: z.boolean().default(false),
});

const UpdateSchema = z.object({
  id: z.string().uuid(),
  display_name: z.string().trim().min(1).max(80).optional(),
  signature: z.string().trim().max(2000).optional(),
  is_default: z.boolean().optional(),
  is_active: z.boolean().optional(),
});

async function clearDefault(admin: ReturnType<typeof createAdminClient>, exceptId?: string) {
  let query = admin.from('mailboxes').update({ is_default: false }).eq('is_default', true);
  if (exceptId) query = query.neq('id', exceptId);
  const { error } = await query;
  return error;
}

export async function GET() {
  try {
    await requireAdmin();
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('mailboxes')
      .select('id, address, display_name, signature, is_default, is_active')
      .order('created_at');
    if (error) return apiError('mailbox_list_failed', 'Could not load mailboxes', 500);
    return Response.json({ mailboxes: data ?? [] });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = CreateSchema.parse(await request.json());
    const admin = createAdminClient();
    const { count } = await admin.from('mailboxes').select('id', { count: 'exact', head: true });
    const makeDefault = body.is_default || (count ?? 0) === 0;
    if (makeDefault) {
      const clearError = await clearDefault(admin);
      if (clearError) return apiError('mailbox_default_failed', 'Could not set the default mailbox', 500);
    }
    const { data, error } = await admin
      .from('mailboxes')
      .insert({
        address: body.address,
        display_name: body.display_name,
        signature: body.signature,
        is_default: makeDefault,
      })
      .select('id')
      .single();
    if (error?.code === '23505') return apiError('mailbox_exists', 'This address already exists', 400);
    if (error || !data) return apiError('mailbox_create_failed', 'Could not add the mailbox', 500);
    return Response.json({ id: data.id }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin();
    const body = UpdateSchema.parse(await request.json());
    const admin = createAdminClient();
    if (body.is_default === true) {
      const clearError = await clearDefault(admin, body.id);
      if (clearError) return apiError('mailbox_default_failed', 'Could not set the default mailbox', 500);
    }
    if (body.is_default === false) {
      const { data: current } = await admin.from('mailboxes').select('is_default').eq('id', body.id).maybeSingle();
      if (current?.is_default) return apiError('mailbox_default_required', 'Set another mailbox as the default first', 400);
    }
    const changes: { display_name?: string; signature?: string; is_default?: boolean; is_active?: boolean } = {};
    if (body.display_name !== undefined) changes.display_name = body.display_name;
    if (body.signature !== undefined) changes.signature = body.signature;
    if (body.is_default !== undefined) changes.is_default = body.is_default;
    if (body.is_active !== undefined) changes.is_active = body.is_active;
    const { error } = await admin.from('mailboxes').update(changes).eq('id', body.id);
    if (error) return apiError('mailbox_update_failed', 'Could not update the mailbox', 500);
    return Response.json({ ok: true });
  } catch (error) {
    return toErrorResponse(error);
  }
}
