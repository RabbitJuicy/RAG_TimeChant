import { redirect } from 'next/navigation';
import { EmailSetup, type MailboxRow } from '@/app/(main)/admin/email/email-setup';
import { requirePageUser } from '@/lib/auth';
import { resendConfig } from '@/lib/email/resend-config';
import { createAdminClient } from '@/lib/supabase/admin';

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

  return (
    <div className="overflow-y-auto px-6 py-6">
      <EmailSetup
        mailboxes={((data ?? []) as MailboxRow[]).filter((box) => !box.address.endsWith('rabbitjuicy.com'))}
        webhookUrl={`${appUrl}/api/webhooks/resend`}
        apiKeySet={Boolean(resend.apiKey)}
        webhookSecretSet={Boolean(resend.webhookSecret)}
      />
    </div>
  );
}
