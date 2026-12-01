import { z } from 'zod';
import { apiError, toErrorResponse } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { resendConfig, writeResendSettings } from '@/lib/email/resend-config';
import { createAdminClient } from '@/lib/supabase/admin';

const SaveSchema = z.object({
  resend_api_key: z.string().trim().max(300).optional(),
  resend_webhook_secret: z.string().trim().max(300).optional(),
});

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const input = SaveSchema.parse(await request.json());
    const changes: { resend_api_key?: string; resend_webhook_secret?: string; updated_at: string } = {
      updated_at: new Date().toISOString(),
    };
    if (input.resend_api_key) changes.resend_api_key = input.resend_api_key;
    if (input.resend_webhook_secret) changes.resend_webhook_secret = input.resend_webhook_secret;
    if (!changes.resend_api_key && !changes.resend_webhook_secret) {
      return apiError('empty', 'Enter a Resend API key or a webhook secret', 400);
    }

    const current = await resendConfig();
    const next = {
      apiKey: changes.resend_api_key ?? current.apiKey,
      webhookSecret: changes.resend_webhook_secret ?? current.webhookSecret,
    };
    const admin = createAdminClient();
    const { error } = await admin.from('integration_settings').upsert({
      id: 1,
      resend_api_key: next.apiKey,
      resend_webhook_secret: next.webhookSecret,
      updated_at: changes.updated_at,
    });
    if (error) {
      try {
        await writeResendSettings(next);
      } catch {
        return apiError('settings_failed', 'Could not save Resend settings', 500);
      }
    }
    return Response.json({ ok: true });
  } catch (error) {
    return toErrorResponse(error);
  }
}
