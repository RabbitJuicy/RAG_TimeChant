import { redirect } from 'next/navigation';
import { ComposeMail } from '@/app/(main)/admin/email/compose/compose-mail';
import { requirePageUser } from '@/lib/auth';
import { resendConfig } from '@/lib/email/resend-config';
import { createAdminClient } from '@/lib/supabase/admin';

export default async function ComposePage() {
  const profile = await requirePageUser();
  if (profile.role !== 'admin') redirect('/dashboard');

  const admin = createAdminClient();
  const { data } = await admin
    .from('mailboxes')
    .select('id, address, display_name')
    .eq('is_active', true)
    .order('display_name', { ascending: true });

  return (
    <div className="overflow-y-auto px-6 py-6">
      <ComposeMail mailboxes={data ?? []} apiKeySet={Boolean((await resendConfig()).apiKey)} />
    </div>
  );
}
