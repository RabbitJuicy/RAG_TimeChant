import Link from 'next/link';
import { Inbox } from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { requirePageUser } from '@/lib/auth';
import { loadInboxBoard } from '@/lib/inbox-board';
import type { FolderKey } from '@/lib/types';
import { formatWhen } from '@/lib/time';
import type { ConversationListItem } from '@/lib/types';

const LABELS: Record<FolderKey, string> = {
  unassigned: 'Unassigned',
  mine: 'Mine',
  drafts: 'Drafts',
  assigned: 'Assigned',
  closed: 'Closed',
};

export default async function InboxPage({
  searchParams,
}: {
  searchParams: Promise<{ folder?: string; mailbox?: string }>;
}) {
  const profile = await requirePageUser();
  const params = await searchParams;
  const folder: FolderKey = params.folder && params.folder in LABELS ? (params.folder as FolderKey) : 'mine';
  const mailbox = params.mailbox;

  const admin = createAdminClient();
  const board = folder === 'drafts' ? await loadInboxBoard(profile.id) : null;
  let rows: ConversationListItem[] = [];
  let errorMessage: string | null = null;

  if (folder === 'drafts' && board && board.draftIds.length === 0) {
    rows = [];
  } else {
    let query = admin
      .from('conversations')
      .select('id, customer_name, customer_email, subject, snippet, category, status, is_read, last_message_at, assigned_to')
      .order('last_message_at', { ascending: false })
      .limit(50);

    if (mailbox) query = query.eq('mailbox_id', mailbox);
    query = query.eq('is_promotional', false);
    if (folder === 'unassigned') query = query.eq('status', 'unassigned');
    if (folder === 'mine') query = query.eq('status', 'in_progress').eq('assigned_to', profile.id);
    if (folder === 'assigned') query = query.eq('status', 'in_progress');
    if (folder === 'closed') query = query.eq('status', 'closed');
    if (folder === 'drafts' && board) query = query.in('id', board.draftIds);

    const { data, error } = await query;
    rows = (data ?? []) as ConversationListItem[];
    errorMessage = error?.message ?? null;
  }

  const assigneeIds = [...new Set(rows.map((row) => row.assigned_to).filter(Boolean))] as string[];
  const { data: assignees } = assigneeIds.length
    ? await admin.from('profiles').select('id, display_name').in('id', assigneeIds)
    : { data: [] };
  const assigneeNames = new Map((assignees ?? []).map((person) => [person.id as string, person.display_name as string]));

  return (
    <div>
      <div className="border-b border-border px-6 py-4">
        <h1 className="text-lg font-semibold">{LABELS[folder]}</h1>
        {folder === 'unassigned' ? (
          <p className="mt-1 text-[13px] text-text-secondary">New mail arrives here. Open a message to read it, then hand it to a colleague.</p>
        ) : null}
      </div>
      {errorMessage ? (
        <p className="px-6 py-16 text-center text-text-secondary">Could not load the inbox. Check Supabase and the migration.</p>
      ) : rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-6 py-16 text-text-secondary">
          <Inbox size={28} className="text-text-tertiary" />
          <p>No conversations yet</p>
        </div>
      ) : (
        <table className="w-full text-left text-[15px]">
          <thead className="border-b border-border text-[13px] text-text-secondary">
            <tr>
              <th className="px-6 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Conversation</th>
              <th className="px-4 py-3 font-medium">Number</th>
              <th className="px-4 py-3 font-medium">Staff</th>
              <th className="px-6 py-3 font-medium">Waiting</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-border hover:bg-bg-hover">
                <td className="px-6 py-4 align-top font-semibold">{row.customer_name || row.customer_email}</td>
                <td className="px-4 py-4 align-top">
                  <Link href={`/inbox/${row.id}`} className="block">
                    <span className={row.is_read ? 'text-text-primary' : 'font-semibold'}>{row.subject || '(No subject)'}</span>
                    {row.snippet ? <span className="mt-1 block truncate text-[13px] text-text-secondary">{row.snippet}</span> : null}
                  </Link>
                </td>
                <td className="px-4 py-4 align-top text-text-secondary">{row.id.slice(0, 8)}</td>
                <td className="px-4 py-4 align-top">{row.assigned_to ? (assigneeNames.get(row.assigned_to) ?? 'Assigned') : 'Unassigned'}</td>
                <td className="px-6 py-4 align-top text-text-secondary">{formatWhen(row.last_message_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="px-6 py-4 text-[13px] text-text-secondary">
        {rows.length === 1 ? '1 conversation' : `${rows.length} conversations`}
      </p>
    </div>
  );
}
