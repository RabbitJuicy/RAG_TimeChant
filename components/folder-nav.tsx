'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Check, FilePen, Inbox, UserRound, Users } from 'lucide-react';
import type { FolderCounts, FolderKey, MailboxCounts } from '@/lib/types';

const FOLDERS: { key: FolderKey; label: string; icon: typeof Inbox }[] = [
  { key: 'unassigned', label: 'Unassigned', icon: Inbox },
  { key: 'mine', label: 'Mine', icon: UserRound },
  { key: 'drafts', label: 'Drafts', icon: FilePen },
  { key: 'assigned', label: 'Assigned', icon: Users },
  { key: 'closed', label: 'Closed', icon: Check },
];

export function FolderNav({
  mailboxes,
  totals,
}: {
  mailboxes: MailboxCounts[];
  totals: FolderCounts;
}) {
  const params = useSearchParams();
  const mailbox = params.get('mailbox');
  const folder = params.get('folder') as FolderKey | null;
  const selected = mailboxes.find((box) => box.id === mailbox);
  const counts = selected ?? totals;

  function href(key: FolderKey) {
    const query = new URLSearchParams();
    if (mailbox) query.set('mailbox', mailbox);
    query.set('folder', key);
    return `/inbox?${query.toString()}`;
  }

  return (
    <div className="flex h-full flex-col px-3 py-3 lg:py-4">
      <p className="hidden px-3 pb-4 text-[15px] font-semibold lg:block">{selected?.display_name ?? 'All inboxes'}</p>
      <nav className="flex gap-1 overflow-x-auto lg:flex-col">
        {FOLDERS.map((item) => {
          const active = folder === item.key;
          const Icon = item.icon;
          return (
            <Link
              key={item.key}
              href={href(item.key)}
              className={`flex items-center justify-between rounded-lg px-3 py-2 text-[15px] ${
                active ? 'bg-accent-subtle text-accent-hover' : 'text-text-primary hover:bg-bg-hover'
              }`}
            >
              <span className="flex items-center gap-2">
                <Icon size={16} />
                {item.label}
              </span>
              <span className={active ? 'text-accent' : 'text-text-secondary'}>{counts[item.key]}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
