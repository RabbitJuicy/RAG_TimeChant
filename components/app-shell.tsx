import Link from 'next/link';
import { Bell, Inbox, Settings } from 'lucide-react';
import { LogoutButton } from '@/components/logout-button';
import type { Profile } from '@/lib/types';

export function AppShell({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  return (
    <div className="flex h-screen flex-col bg-bg-primary text-text-primary">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-bg-primary px-4">
        <nav className="flex items-center gap-6 text-[15px]">
          <Link href="/dashboard" className="font-heading text-lg">
            RAG Email System
          </Link>
          <Link href="/dashboard" className="text-text-primary hover:text-accent">
            Inboxes
          </Link>
          <Link href="/settings" className="text-text-secondary hover:text-text-primary">
            Settings
          </Link>
          {profile.role === 'admin' ? (
            <Link href="/admin/email" className="text-text-secondary hover:text-text-primary">
              Email
            </Link>
          ) : null}
          {profile.role === 'admin' ? (
            <Link href="/admin/knowledge" className="text-text-secondary hover:text-text-primary">
              Knowledge
            </Link>
          ) : null}
          {profile.role === 'admin' ? (
            <Link href="/admin/staff" className="text-text-secondary hover:text-text-primary">
              Staff
            </Link>
          ) : null}
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/settings" aria-label="Notifications" className="text-text-secondary">
            <Bell size={18} />
          </Link>
          <span className="hidden text-[13px] text-text-secondary sm:inline">{profile.display_name}</span>
          <LogoutButton />
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col pb-16 lg:pb-0">{children}</div>
      <nav className="fixed inset-x-0 bottom-0 flex h-16 items-center justify-around border-t border-border bg-bg-card lg:hidden">
        <Link href="/dashboard" className="flex flex-col items-center gap-1 text-[13px] text-text-secondary">
          <Inbox size={18} />
          Inboxes
        </Link>
        <Link href="/inbox?folder=mine" className="flex flex-col items-center gap-1 text-[13px] text-text-secondary">
          <Inbox size={18} />
          Mine
        </Link>
        <Link href="/settings" className="flex flex-col items-center gap-1 text-[13px] text-text-secondary">
          <Settings size={18} />
          Settings
        </Link>
      </nav>
    </div>
  );
}
