import 'server-only';
import { JUNK_KEYWORD_ADDRESS, junkKeywordError, matchingJunkKeyword, normalizeJunkKeyword, readKeywordList } from '@/lib/email/junk-rules';
import { createAdminClient } from '@/lib/supabase/admin';

type Admin = ReturnType<typeof createAdminClient>;

async function keywordRow(admin: Admin) {
  const { data, error } = await admin
    .from('conversations')
    .select('id, snippet')
    .eq('customer_email', JUNK_KEYWORD_ADDRESS)
    .limit(1)
    .maybeSingle();
  if (error) throw new Error('Could not load junk keywords');
  return data;
}

export async function listJunkKeywords() {
  const row = await keywordRow(createAdminClient());
  return readKeywordList(row?.snippet ?? null);
}

async function ensureKeywordRow(admin: Admin) {
  const existing = await keywordRow(admin);
  if (existing) return existing;
  const { data: mailbox } = await admin.from('mailboxes').select('id').eq('is_active', true).eq('is_default', true).maybeSingle();
  const mailboxId = mailbox?.id as string | undefined;
  if (!mailboxId) throw new Error('No default mailbox');
  const inserted = await admin
    .from('conversations')
    .insert({
      mailbox_id: mailboxId,
      customer_email: JUNK_KEYWORD_ADDRESS,
      customer_name: 'Junk keywords',
      subject: 'Junk keywords',
      status: 'closed',
      is_promotional: true,
      snippet: JSON.stringify({ keywords: [] }),
      closed_at: new Date().toISOString(),
    })
    .select('id, snippet')
    .single();
  if (inserted.error || !inserted.data) throw new Error('Could not save junk keywords');
  return inserted.data;
}

export async function saveJunkKeywords(keywords: string[]) {
  const admin = createAdminClient();
  const row = await ensureKeywordRow(admin);
  const { error } = await admin
    .from('conversations')
    .update({ snippet: JSON.stringify({ keywords }) })
    .eq('id', row.id);
  if (error) throw new Error('Could not save junk keywords');
}

export async function junkSkipReason(address: string, text: string) {
  const admin = createAdminClient();
  const keywords = readKeywordList((await keywordRow(admin))?.snippet ?? null);
  if (matchingJunkKeyword(text, keywords)) return 'keyword' as const;
  const sender = address.trim().toLowerCase();
  if (!sender || sender === JUNK_KEYWORD_ADDRESS) return null;
  const { data, error } = await admin
    .from('conversations')
    .select('id')
    .eq('customer_email', sender)
    .eq('is_promotional', true)
    .neq('customer_email', JUNK_KEYWORD_ADDRESS)
    .limit(1);
  if (error) throw new Error('Could not check blocked addresses');
  return data && data.length > 0 ? ('blocked' as const) : null;
}

export function nextKeywordList(current: string[], raw: string) {
  const keyword = normalizeJunkKeyword(raw);
  const error = junkKeywordError(keyword);
  if (error) return { error, keywords: current };
  if (current.includes(keyword)) return { error: 'That keyword is already saved', keywords: current };
  if (current.length >= 40) return { error: 'You can save 40 keywords', keywords: current };
  return { error: null, keywords: [...current, keyword] };
}
