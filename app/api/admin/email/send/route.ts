import { z } from 'zod';
import { Resend } from 'resend';
import { apiError, toErrorResponse } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { attachmentProblem, filesFromForm, saveAttachments } from '@/lib/email/attachments';
import { resendConfig } from '@/lib/email/resend-config';
import { createAdminClient } from '@/lib/supabase/admin';

const SendSchema = z.object({
  mailbox_id: z.string().uuid(),
  to: z.string().trim().email(),
  subject: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(20000),
});

export async function POST(request: Request) {
  try {
    const profile = await requireAdmin();
    const form = await request.formData();
    const files = filesFromForm(form);
    const blocked = files.map(attachmentProblem).find(Boolean);
    if (blocked) return apiError('attachment_rejected', blocked, 400);
    const input = SendSchema.parse({
      mailbox_id: String(form.get('mailbox_id') ?? ''),
      to: String(form.get('to') ?? ''),
      subject: String(form.get('subject') ?? ''),
      body: String(form.get('body') ?? ''),
    });
    const { apiKey } = await resendConfig();
    if (!apiKey) return apiError('resend_not_configured', 'Add the Resend API key on the Email page before sending', 400);

    const admin = createAdminClient();
    const { data: mailbox, error: mailboxError } = await admin
      .from('mailboxes')
      .select('id, address, display_name, signature')
      .eq('id', input.mailbox_id)
      .eq('is_active', true)
      .maybeSingle();
    if (mailboxError || !mailbox) return apiError('mailbox_not_found', 'Choose an active mailbox', 400);

    const to = input.to.toLowerCase();
    const text = mailbox.signature ? `${input.body}\n\n${mailbox.signature}` : input.body;
    const { data: conversation, error: conversationError } = await admin
      .from('conversations')
      .insert({
        mailbox_id: mailbox.id,
        customer_email: to,
        subject: input.subject,
        status: 'in_progress',
        assigned_to: profile.id,
        last_message_direction: 'outbound',
        is_read: true,
        first_response_at: new Date().toISOString(),
      })
      .select('id')
      .single();
    if (conversationError || !conversation) return apiError('conversation_failed', 'Could not start the email', 500);

    const domain = process.env.INBOUND_DOMAIN || 'cs.rabbitjuicy.com';
    const messageId = `<${crypto.randomUUID()}@${domain}>`;
    const { data: message, error: messageError } = await admin
      .from('messages')
      .insert({
        conversation_id: conversation.id,
        direction: 'outbound',
        message_id: messageId,
        from_address: mailbox.address,
        from_name: mailbox.display_name,
        to_addresses: [to],
        subject: input.subject,
        body_text: text,
        sent_by: profile.id,
        send_status: 'sending',
        ai_status: 'skipped',
      })
      .select('id')
      .single();
    if (messageError || !message) return apiError('message_failed', 'Could not save the email', 500);

    let attachments: { filename: string; content: Buffer }[] = [];
    try {
      attachments = await saveAttachments(admin, conversation.id, message.id, files);
    } catch (error) {
      await admin.from('messages').update({ send_status: 'failed', send_error: 'Could not store an attachment' }).eq('id', message.id);
      return apiError('attachment_failed', error instanceof Error ? error.message : 'Could not store an attachment', 400);
    }

    const resend = new Resend(apiKey);
    const sent = await resend.emails.send({
      from: `${mailbox.display_name} <${mailbox.address}>`,
      to: [to],
      subject: input.subject,
      text,
      replyTo: `reply+${conversation.id}@${domain}`,
      headers: { 'Message-ID': messageId },
      attachments: attachments.map((file) => ({ filename: file.filename, content: file.content })),
    });

    if (sent.error) {
      await admin.from('messages').update({ send_status: 'failed', send_error: sent.error.message }).eq('id', message.id);
      return apiError('send_failed', sent.error.message, 502);
    }

    await admin.from('messages').update({ send_status: 'sent', resend_email_id: sent.data?.id ?? null }).eq('id', message.id);
    return Response.json({ id: conversation.id });
  } catch (error) {
    return toErrorResponse(error);
  }
}
