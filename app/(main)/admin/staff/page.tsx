import { redirect } from 'next/navigation';
import { requirePageUser } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { StaffManager, type StaffRow } from '@/app/(main)/admin/staff/staff-manager';

export default async function StaffPage() {
  const profile = await requirePageUser();
  if (profile.role !== 'admin') redirect('/inbox');

  const admin = createAdminClient();
  const { data } = await admin
    .from('profiles')
    .select('id, email, display_name, role, is_active')
    .order('created_at', { ascending: true });

  return (
    <div className="overflow-y-auto px-6 py-6">
      <StaffManager currentUserId={profile.id} initialStaff={(data ?? []) as StaffRow[]} />
    </div>
  );
}
