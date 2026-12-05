import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AssignStaff } from '@/app/(main)/inbox/[id]/assign-staff';
import { JunkBlock } from '@/app/(main)/inbox/[id]/junk-block';
import { ReplyComposer } from '@/app/(main)/inbox/[id]/reply-composer';
import { createAdminClient } from '@/lib/supabase/admin';
import { requirePageUser } from '@/lib/auth';
import { formatWhen } from '@/lib/time';

const STATUS_LABEL = {
  unassigned: 'Unassigned',
  in_progress: 'Assigned',
  closed: 'Closed',
} as const;

const CATEGORY_LABEL: Record<string, string> = {
  產品查詢: 'Product enquiry',
  報價請求: 'Quote request',
  投訴: 'Complaint',
  技術支援: 'Technical support',
  其他: 'Other',
};

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePageUser();
  const { id } = await params;
  const admin = createAdminClient();
  const { data: conversation } = await admin
    .from('conversations')
    .select('id, customer_name, customer_email, subject, status, category, assigned_to, mailbox_id, is_promotional')
    .eq('id', id)
    .maybeSingle();

  if (!conversation) notFound();

  const [{ data: messages }, assigneeResult, { data: related }, { data: draft }, { data: staff }] = await Promise.all([
    admin
      .from('messages')
      .select('id, from_name, from_address, body_text, created_at, direction')
      .eq('conversation_id', id)
      .order('created_at', { ascending: true }),
    conversation.assigned_to
      ? admin.from('profiles').select('display_name').eq('id', conversation.assigned_to).maybeSingle()
      : Promise.resolve({ data: null }),
    admin
      .from('conversations')
      .select('id, subject, last_message_at')
      .eq('customer_email', conversation.customer_email)
      .neq('id', id)
      .order('last_message_at', { ascending: false })
      .limit(8),
    admin.from('drafts').select('body').eq('conversation_id', id).eq('status', 'pending').maybeSingle(),
    admin.from('profiles').select('id, display_name').eq('is_active', true).order('display_name'),
  ]);
  const messageIds = (messages ?? []).map((message) => message.id);
  const { data: attachments } = messageIds.length
    ? await admin.from('attachments').select('id, message_id, filename, status').in('message_id', messageIds)
    : { data: [] };

  const status = conversation.status as keyof typeof STATUS_LABEL;

  return (
    <div className="flex min-h-full">
      <section className="min-w-0 flex-1">
        <div className="border-b border-border px-6 py-4">
          <Link href={`/inbox?mailbox=${conversation.mailbox_id}&folder=mine`} className="text-[13px] text-text-secondary">
            Back to list
          </Link>
          <h1 className="mt-2 text-lg">{conversation.subject || '(No subject)'}</h1>
        </div>
        <div className="space-y-4 px-6 py-4">
          {(messages ?? []).map((message) => (
            <article
              key={message.id}
              className={`rounded-xl border border-border p-4 ${message.direction === 'outbound' ? 'bg-bg-hover' : 'bg-bg-card'}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{message.from_name || message.from_address}</p>
                  <p className="text-[13px] text-text-secondary">{message.from_address}</p>
                </div>
                <p className="text-[13px] text-text-secondary">{formatWhen(message.created_at)}</p>
              </div>
              <p className="mt-4 whitespace-pre-wrap leading-7">{message.body_text || ''}</p>
              {(attachments ?? []).some((file) => file.message_id === message.id && file.status === 'stored') ? (
                <ul className="mt-3 space-y-1">
                  {(attachments ?? [])
                    .filter((file) => file.message_id === message.id && file.status === 'stored')
                    .map((file) => (
                      <li key={file.id}>
                        <a href={`/api/attachments/${file.id}`} className="text-[13px] text-accent hover:text-accent-hover">
                          {file.filename}
                        </a>
                      </li>
                    ))}
                </ul>
              ) : null}
            </article>
          ))}
        </div>
        <JunkBlock
          conversationId={conversation.id}
          address={conversation.customer_email}
          blocked={Boolean(conversation.is_promotional)}
        />
        <AssignStaff
          conversationId={conversation.id}
          staff={staff ?? []}
          assignedTo={conversation.assigned_to}
          assigneeName={assigneeResult.data?.display_name ?? null}
        />
        <ReplyComposer
          conversationId={conversation.id}
          initialDraft={draft?.body ?? ''}
          ragReady={Boolean(process.env.OPENROUTER_API_KEY)}
        />
      </section>
      <aside className="hidden w-[280px] shrink-0 border-l border-border bg-bg-card px-4 py-5 lg:block">
        <h2 className="text-lg">Overview</h2>
        <dl className="mt-4 space-y-3 text-[15px]">
          <div className="flex items-center justify-between">
            <dt className="text-text-secondary">Status</dt>
            <dd>{STATUS_LABEL[status] ?? conversation.status}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-text-secondary">Assignee</dt>
            <dd>{assigneeResult.data?.display_name ?? 'Unassigned'}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-text-secondary">Topic</dt>
            <dd>{conversation.category ? (CATEGORY_LABEL[conversation.category] ?? conversation.category) : 'None'}</dd>
          </div>
        </dl>
        <div className="mt-6 border-t border-border pt-4">
          <p className="font-semibold">{conversation.customer_name || conversation.customer_email}</p>
          <p className="text-[13px] text-text-secondary">{conversation.customer_email}</p>
        </div>
        {(related ?? []).length > 0 ? (
          <div className="mt-6 border-t border-border pt-4">
            <h2 className="text-lg">Other conversations</h2>
            <ul className="mt-3 space-y-2">
              {(related ?? []).map((item) => (
                <li key={item.id}>
                  <Link href={`/inbox/${item.id}`} className="block text-[13px] text-accent hover:text-accent-hover">
                    {item.subject || '(No subject)'}
                  </Link>
                  <p className="text-[13px] text-text-tertiary">{formatWhen(item.last_message_at)}</p>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
