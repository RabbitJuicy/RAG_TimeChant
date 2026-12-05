import Link from 'next/link';
import { JunkKeywords } from '@/app/(main)/settings/junk-keywords';
import { requirePageUser } from '@/lib/auth';
import { listJunkKeywords } from '@/lib/email/junk-store';
import { LogoutButton } from '@/components/logout-button';

export default async function SettingsPage() {
  const profile = await requirePageUser();
  return (
    <div className="overflow-y-auto px-6 py-6">
      <h1 className="text-2xl">Settings</h1>
      <section className="mt-6 rounded-xl border border-border bg-bg-card p-4">
        <p className="font-semibold">{profile.display_name}</p>
        <p className="text-[13px] text-text-secondary">{profile.email}</p>
        <p className="mt-2 text-[13px] text-text-secondary">{profile.role === 'admin' ? 'Admin' : 'Staff'}</p>
        {profile.role === 'admin' ? (
          <p className="mt-4">
            <Link href="/admin/staff" className="text-[15px] text-text-secondary hover:text-text-primary">
              Staff
            </Link>
          </p>
        ) : null}
        <div className="mt-4">
          <LogoutButton />
        </div>
      </section>
      {profile.role === 'admin' ? <JunkKeywords initialKeywords={await listJunkKeywords()} /> : null}
      <p className="mt-6 text-[13px] text-text-secondary">Notification switches will appear when phone alerts are ready.</p>
    </div>
  );
}
