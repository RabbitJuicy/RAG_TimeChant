import Link from 'next/link';
import { redirect } from 'next/navigation';
import { EmailSetup, type MailboxRow } from '@/app/(main)/admin/email/email-setup';
import { requirePageUser } from '@/lib/auth';
import { resendConfig } from '@/lib/email/resend-config';
import { loadInboxBoard } from '@/lib/inbox-board';
import { createAdminClient } from '@/lib/supabase/admin';
import type { MailboxCounts } from '@/lib/types';

export default async function EmailAdminPage() {
  const profile = await requirePageUser();
  if (profile.role !== 'admin') redirect('/dashboard');

  const admin = createAdminClient();
  const { data } = await admin
    .from('mailboxes')
    .select('id, address, display_name, signature, is_default, is_active')
    .order('created_at', { ascending: true });
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  const resend = await resendConfig();
  const board = await loadInboxBoard(profile.id);
  const mailboxes = (data ?? []) as MailboxRow[];

  return (
    <div className="overflow-y-auto px-6 py-6">
      <h1 className="text-2xl">Email</h1>
      <p className="mt-2 max-w-3xl text-[13px] text-text-secondary">
        Every address below can receive mail into this system. Counts are the messages already stored here.
      </p>
      {board.mailboxes.length === 0 ? (
        <section className="mt-6 rounded-xl border border-border bg-bg-card p-8 text-center text-text-secondary">
          No mailbox yet.
        </section>
      ) : (
        <>
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {board.mailboxes.map((box) => (
              <MailboxCard key={box.id} box={box} />
            ))}
          </div>
          <div className="mt-6 overflow-x-auto rounded-xl border border-border bg-bg-card">
            <table className="w-full min-w-[720px] text-left text-[15px]">
              <thead className="border-b border-border text-[13px] text-text-secondary">
                <tr>
                  <th className="px-4 py-3 font-medium">Inbox Name</th>
                  <th className="px-4 py-3 font-medium">Address</th>
                  <th className="px-4 py-3 font-medium">Unassigned</th>
                  <th className="px-4 py-3 font-medium">Mine</th>
                  <th className="px-4 py-3 font-medium">Assigned</th>
                </tr>
              </thead>
              <tbody>
                {board.mailboxes.map((box) => (
                  <tr key={box.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3">
                      <Link href={`/inbox?mailbox=${box.id}&folder=unassigned`} className="text-accent hover:text-accent-hover">
                        {box.display_name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-text-secondary">{box.address}</td>
                    <td className="px-4 py-3 text-accent">{box.unassigned}</td>
                    <td className="px-4 py-3 text-accent">{box.mine}</td>
                    <td className="px-4 py-3 text-accent">{box.assigned}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <div className="mt-8">
        <EmailSetup
          mailboxes={mailboxes}
          webhookUrl={`${appUrl}/api/webhooks/resend`}
          apiKeySet={Boolean(resend.apiKey)}
          webhookSecretSet={Boolean(resend.webhookSecret)}
        />
      </div>
    </div>
  );
}

function MailboxCard({ box }: { box: MailboxCounts }) {
  const rows = [
    ['unassigned', 'Unassigned'],
    ['mine', 'Mine'],
    ['assigned', 'Assigned'],
    ['drafts', 'Drafts'],
  ] as const;
  return (
    <article className="overflow-hidden rounded-xl border border-border bg-bg-card">
      <div className="h-1 bg-accent" />
      <div className="p-4">
        <h2 className="text-lg">{box.display_name}</h2>
        <p className="text-[13px] text-text-secondary">{box.address}</p>
        <dl className="mt-4 space-y-2">
          {rows.map(([key, label]) => (
            <div key={key} className="flex items-center justify-between">
              <dt>{label}</dt>
              <dd>
                <Link href={`/inbox?mailbox=${box.id}&folder=${key}`} className="text-accent hover:text-accent-hover">
                  {box[key]}
                </Link>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </article>
  );
}
