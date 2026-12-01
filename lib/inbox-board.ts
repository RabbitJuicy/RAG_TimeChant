import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import type { FolderCounts, MailboxCounts } from '@/lib/types';

const EMPTY_COUNTS: FolderCounts = {
  unassigned: 0,
  mine: 0,
  drafts: 0,
  assigned: 0,
  closed: 0,
};

export async function loadInboxBoard(userId: string) {
  const admin = createAdminClient();
  const [{ data: mailboxes, error: mailboxError }, { data: conversations, error: conversationError }, { data: drafts, error: draftError }] =
    await Promise.all([
      admin.from('mailboxes').select('id, address, display_name').eq('is_active', true).order('display_name'),
      admin.from('conversations').select('id, mailbox_id, status, assigned_to, is_promotional'),
      admin.from('drafts').select('conversation_id').in('status', ['pending', 'sending']),
    ]);

  const draftIds = new Set((drafts ?? []).map((row) => row.conversation_id as string));
  const rows = conversations ?? [];
  const counts: MailboxCounts[] = (mailboxes ?? []).map((box) => {
    const own = rows.filter((row) => row.mailbox_id === box.id);
    const customer = own.filter((row) => !row.is_promotional);
    return {
      id: box.id,
      address: box.address,
      display_name: box.display_name,
      unassigned: customer.filter((row) => row.status === 'unassigned').length,
      mine: customer.filter((row) => row.status === 'in_progress' && row.assigned_to === userId).length,
      assigned: customer.filter((row) => row.status === 'in_progress').length,
      drafts: customer.filter((row) => draftIds.has(row.id)).length,
      closed: customer.filter((row) => row.status === 'closed').length,
    };
  });

  const totals = counts.reduce<FolderCounts>(
    (sum, box) => ({
      unassigned: sum.unassigned + box.unassigned,
      mine: sum.mine + box.mine,
      drafts: sum.drafts + box.drafts,
      assigned: sum.assigned + box.assigned,
      closed: sum.closed + box.closed,
    }),
    { ...EMPTY_COUNTS },
  );

  return {
    mailboxes: counts,
    totals,
    draftIds: [...draftIds],
    error: mailboxError?.message || conversationError?.message || draftError?.message || null,
  };
}
