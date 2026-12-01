import { Suspense } from 'react';
import { FolderNav } from '@/components/folder-nav';
import { requirePageUser } from '@/lib/auth';
import { loadInboxBoard } from '@/lib/inbox-board';

export default async function InboxLayout({ children }: { children: React.ReactNode }) {
  const profile = await requirePageUser();
  const board = await loadInboxBoard(profile.id);

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <aside className="w-full shrink-0 border-b border-border bg-bg-card lg:w-[220px] lg:border-b-0 lg:border-r">
        <Suspense>
          <FolderNav mailboxes={board.mailboxes} totals={board.totals} />
        </Suspense>
      </aside>
      <div className="min-w-0 flex-1 overflow-y-auto bg-bg-primary">{children}</div>
    </div>
  );
}
