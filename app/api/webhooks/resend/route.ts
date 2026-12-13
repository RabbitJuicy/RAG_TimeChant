import { after } from 'next/server';
import { Resend } from 'resend';
import { parseInbound } from '@/lib/email/parse-inbound';
import { runJobs } from '@/lib/jobs/run';
import { junkSkipReason } from '@/lib/email/junk-store';
import { decideInbound } from '@/lib/email/skip-inbound';
import { resendConfig } from '@/lib/email/resend-config';
import { createAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function GET() {
  const { apiKey, webhookSecret } = await resendConfig();
  const key = apiKey ? 'Set' : 'Not set';
  const secret = webhookSecret ? 'Set' : 'Not set';
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>RAG Email System webhook</title>
  <style>
    body { margin: 0; background: #FAF9F5; color: #1F1E1D; font: 15px/1.6 "Segoe UI", "PingFang HK", sans-serif; }
    main { max-width: 520px; margin: 64px auto; padding: 0 16px; }
    section { background: #fff; border: 1px solid #E8E6E1; border-radius: 12px; padding: 20px; }
    h1 { font: 24px Georgia, serif; margin: 0 0 12px; }
    p { margin: 0 0 12px; color: #6B6966; }
    dt { color: #6B6966; }
    dd { margin: 0 0 8px; }
  </style>
</head>
<body>
  <main>
    <section>
      <h1>RAG Email System webhook</h1>
      <p>This address is working. Opening it in a browser does not receive mail. Resend sends each email here with POST.</p>
      <dl>
        <dt>Resend API key</dt><dd>${key}</dd>
        <dt>Webhook secret</dt><dd>${secret}</dd>
      </dl>
      <p>Save both on the Email page. Resend cannot call localhost, so the webhook URL in Resend must be a public address.</p>
    </section>
  </main>
</body>
</html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
}

export async function POST(request: Request) {
  const payload = await request.text();
  const { apiKey, webhookSecret } = await resendConfig();
  if (!apiKey || !webhookSecret) {
    return Response.json({ error: 'Resend is not configured' }, { status: 500 });
  }

  const resend = new Resend(apiKey);
  let event: ReturnType<Resend['webhooks']['verify']>;
  try {
    event = resend.webhooks.verify({
      payload,
      headers: {
        id: request.headers.get('svix-id') ?? '',
        timestamp: request.headers.get('svix-timestamp') ?? '',
        signature: request.headers.get('svix-signature') ?? '',
      },
      webhookSecret,
    });
  } catch {
    return Response.json({ error: 'Invalid signature' }, { status: 400 });
  }

  if (event.type !== 'email.received') return Response.json({ ok: true });

  const received = await resend.emails.receiving.get(event.data.email_id);
  if (received.error || !received.data) {
    return Response.json({ error: 'Could not fetch the message' }, { status: 500 });
  }

  const email = received.data;
  const decision = decideInbound({
    from: email.from,
    headers: email.headers,
    text: email.text,
    subject: email.subject,
  });
  if (decision.action === 'skip') return Response.json({ ok: true, skipped: decision.reason });

  const junk = await junkSkipReason(decision.fromAddress, `${email.subject ?? ''}\n${email.text ?? ''}`);
  if (junk) return Response.json({ ok: true, skipped: junk });

  const admin = createAdminClient();
  const { data: mailboxes, error: mailboxError } = await admin
    .from('mailboxes')
    .select('id, address, is_default')
    .eq('is_active', true);
  if (mailboxError) return Response.json({ error: 'Could not load mailboxes' }, { status: 500 });

  const parsed = parseInbound({
    from: decision,
    to: email.to,
    cc: email.cc ?? [],
    subject: email.subject,
    text: email.text,
    html: email.html,
    headers: email.headers,
    messageId: email.message_id,
    resendEmailId: email.id,
    createdAt: email.created_at,
    attachmentCount: email.attachments.length,
    mailboxes: mailboxes ?? [],
    inboundDomain: process.env.INBOUND_DOMAIN ?? 'cs.rabbitjuicy.com',
  });
  if (!parsed.mailboxId) return Response.json({ error: 'No default mailbox' }, { status: 500 });

  const { error } = await admin.rpc('ingest_inbound_message', { p: parsed.payload });
  if (error && error.code !== '23505') {
    return Response.json({ error: 'Could not store the message' }, { status: 500 });
  }

  after(() => {
    runJobs().catch(() => undefined);
  });
  return Response.json({ ok: true });
}
