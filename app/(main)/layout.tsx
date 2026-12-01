import { AppShell } from '@/components/app-shell';
import { requirePageUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function MainLayout({ children }: { children: React.ReactNode }) {
  const profile = await requirePageUser();
  return <AppShell profile={profile}>{children}</AppShell>;
}
