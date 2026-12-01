import Link from 'next/link';
import { requirePageUser } from '@/lib/auth';
import { loadInboxBoard } from '@/lib/inbox-board';
import type { MailboxCounts } from '@/lib/types';

const ROWS = [
  { key: 'unassigned', label: 'Unassigned' },
  { key: 'mine', label: 'Mine' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'drafts', label: 'Drafts' },
] as const;

export default async function DashboardPage() {
  const profile = await requirePageUser();
  const board = await loadInboxBoard(profile.id);

  return (
    <div className="overflow-y-auto px-6 py-6">
      <h1 className="text-2xl">Inbox overview</h1>
      <p className="mt-2 max-w-2xl text-[13px] text-text-secondary">
        Open a message and read it, then assign that message to a colleague. The same address can be followed by different staff.
      </p>
      {board.error ? (
        <p className="mt-8 text-text-secondary">Could not load inboxes. Check Supabase and the migration.</p>
      ) : board.mailboxes.length === 0 ? (
        <section className="mt-6 rounded-xl border border-border bg-bg-card p-8 text-center text-text-secondary">
          No mailbox yet. Each address will appear here after it is added on the Email page.
        </section>
      ) : (
        <>
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {board.mailboxes.map((box) => (
              <MailboxCard key={box.id} box={box} />
            ))}
          </div>
          <div className="mt-6 overflow-hidden rounded-xl border border-border bg-bg-card">
            <table className="w-full text-left text-[15px]">
              <thead className="border-b border-border text-[13px] text-text-secondary">
                <tr>
                  <th className="px-4 py-3 font-medium">Inbox</th>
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
    </div>
  );
}

function MailboxCard({ box }: { box: MailboxCounts }) {
  return (
    <article className="overflow-hidden rounded-xl border border-border bg-bg-card">
      <div className="h-1 bg-accent" />
      <div className="p-4">
        <h2 className="text-lg">{box.display_name}</h2>
        <p className="text-[13px] text-text-secondary">{box.address}</p>
        <dl className="mt-4 space-y-2">
          {ROWS.map((row) => (
            <div key={row.key} className="flex items-center justify-between">
              <dt>{row.label}</dt>
              <dd>
                <Link
                  href={`/inbox?mailbox=${box.id}&folder=${row.key}`}
                  className="text-accent hover:text-accent-hover"
                >
                  {box[row.key]}
                </Link>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </article>
  );
}
