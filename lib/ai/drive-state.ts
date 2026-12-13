import 'server-only';
import { type DriveMark } from '@/lib/ai/drive-monday';
import { createAdminClient } from '@/lib/supabase/admin';

export const DRIVE_SYNC_ADDRESS = 'drive-monday@internal.local';

type Admin = ReturnType<typeof createAdminClient>;

function readMarks(snippet: string | null) {
  if (!snippet) return [] as DriveMark[];
  try {
    const parsed = JSON.parse(snippet) as { files?: DriveMark[] };
    if (!Array.isArray(parsed.files)) return [];
    return parsed.files.filter((file) => file && typeof file.id === 'string' && typeof file.modifiedTime === 'string');
  } catch {
    return [];
  }
}

async function syncRow(admin: Admin) {
  const { data, error } = await admin.from('conversations').select('id, snippet').eq('customer_email', DRIVE_SYNC_ADDRESS).limit(1).maybeSingle();
  if (error) throw new Error('Could not load the Monday Drive record');
  return data;
}

async function ensureSyncRow(admin: Admin) {
  const existing = await syncRow(admin);
  if (existing) return existing;
  const { data: mailbox } = await admin.from('mailboxes').select('id').eq('is_active', true).eq('is_default', true).maybeSingle();
  const mailboxId = mailbox?.id as string | undefined;
  if (!mailboxId) throw new Error('No default mailbox');
  const inserted = await admin
    .from('conversations')
    .insert({
      mailbox_id: mailboxId,
      customer_email: DRIVE_SYNC_ADDRESS,
      customer_name: 'Drive Monday',
      subject: 'Drive Monday',
      status: 'closed',
      is_promotional: true,
      snippet: JSON.stringify({ files: [] }),
      closed_at: new Date().toISOString(),
    })
    .select('id, snippet')
    .single();
  if (inserted.error || !inserted.data) throw new Error('Could not save the Monday Drive record');
  return inserted.data;
}

export async function loadDriveMarks() {
  const row = await syncRow(createAdminClient());
  return readMarks(row?.snippet ?? null);
}

export async function saveDriveMarks(files: DriveMark[]) {
  const admin = createAdminClient();
  const row = await ensureSyncRow(admin);
  const { error } = await admin.from('conversations').update({ snippet: JSON.stringify({ files }) }).eq('id', row.id);
  if (error) throw new Error('Could not save the Monday Drive record');
}
