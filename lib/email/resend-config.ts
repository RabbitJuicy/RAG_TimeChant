import 'server-only';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createAdminClient } from '@/lib/supabase/admin';

export type ResendSettings = { apiKey: string; webhookSecret: string };

const filePath = path.join(process.cwd(), '.data', 'integration-settings.json');

async function readFileSettings(): Promise<ResendSettings> {
  try {
    const parsed = JSON.parse(await readFile(filePath, 'utf8')) as Partial<ResendSettings>;
    return { apiKey: parsed.apiKey?.trim() ?? '', webhookSecret: parsed.webhookSecret?.trim() ?? '' };
  } catch {
    return { apiKey: '', webhookSecret: '' };
  }
}

export async function writeResendSettings(next: ResendSettings) {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, JSON.stringify(next), { mode: 0o600 });
}

export async function resendConfig(): Promise<ResendSettings> {
  const fromEnv = {
    apiKey: process.env.RESEND_API_KEY?.trim() ?? '',
    webhookSecret: process.env.RESEND_WEBHOOK_SECRET?.trim() ?? '',
  };
  const fromFile = await readFileSettings();
  let fromDb = { apiKey: '', webhookSecret: '' };
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('integration_settings')
      .select('resend_api_key, resend_webhook_secret')
      .eq('id', 1)
      .maybeSingle();
    if (!error && data) {
      fromDb = {
        apiKey: String(data.resend_api_key ?? ''),
        webhookSecret: String(data.resend_webhook_secret ?? ''),
      };
    }
  } catch {
    fromDb = { apiKey: '', webhookSecret: '' };
  }
  return {
    apiKey: fromDb.apiKey || fromFile.apiKey || fromEnv.apiKey,
    webhookSecret: fromDb.webhookSecret || fromFile.webhookSecret || fromEnv.webhookSecret,
  };
}
