import { z } from 'zod';
import { Resend } from 'resend';
import { apiError, toErrorResponse } from '@/lib/api';
import { requireUser } from '@/lib/auth';
import { attachmentProblem, filesFromForm, saveAttachments } from '@/lib/email/attachments';
import { resendConfig } from '@/lib/email/resend-config';
import { createAdminClient } from '@/lib/supabase/admin';

const ReplySchema = z.object({
  body: z.string().trim().min(1).max(20000),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const profile = await requireUser();
    const { id } = await context.params;
    const form = await request.formData();
    const files = filesFromForm(form);
    const blocked = files.map(attachmentProblem).find(Boolean);
    if (blocked) return apiError('attachment_rejected', blocked, 400);
    const input = ReplySchema.parse({ body: String(form.get('body') ?? '') });
    const { apiKey } = await resendConfig();
    if (!apiKey) return apiError('resend_not_configured', 'Add the Resend API key on the Email page before sending', 400);

    const admin = createAdminClient();
    const { data: conversation } = await admin
      .from('conversations')
      .select('id, customer_email, subject, status, assigned_to, mailbox_id')
      .eq('id', id)
      .maybeSingle();
    if (!conversation) return apiError('not_found', 'Conversation not found', 404);
    if (conversation.status === 'in_progress' && conversation.assigned_to && conversation.assigned_to !== profile.id && profile.role !== 'admin') {
      return apiError('forbidden', 'Someone else is handling this email', 403);
    }

    const { data: mailbox } = await admin
      .from('mailboxes')
      .select('address, display_name, signature')
      .eq('id', conversation.mailbox_id)
      .maybeSingle();
    if (!mailbox) return apiError('mailbox_not_found', 'This inbox has no sending address', 400);

    const text = mailbox.signature ? `${input.body}\n\n${mailbox.signature}` : input.body;
    const domain = process.env.INBOUND_DOMAIN || 'cs.rabbitjuicy.com';
    const messageId = `<${crypto.randomUUID()}@${domain}>`;
    const subject = conversation.subject?.startsWith('Re:') ? conversation.subject : `Re: ${conversation.subject || ''}`;
    const { data: message, error: messageError } = await admin
      .from('messages')
      .insert({
        conversation_id: id,
        direction: 'outbound',
        message_id: messageId,
        from_address: mailbox.address,
        from_name: mailbox.display_name,
        to_addresses: [conversation.customer_email],
        subject,
        body_text: text,
        sent_by: profile.id,
        send_status: 'sending',
        ai_status: 'skipped',
      })
      .select('id')
      .single();
    if (messageError || !message) return apiError('message_failed', 'Could not save the reply', 500);

    let attachments: { filename: string; content: Buffer }[] = [];
    try {
      attachments = await saveAttachments(admin, id, message.id, files);
    } catch (error) {
      await admin.from('messages').update({ send_status: 'failed', send_error: 'Could not store an attachment' }).eq('id', message.id);
      return apiError('attachment_failed', error instanceof Error ? error.message : 'Could not store an attachment', 400);
    }

    const resend = new Resend(apiKey);
    const sent = await resend.emails.send({
      from: `${mailbox.display_name} <${mailbox.address}>`,
      to: [conversation.customer_email],
      subject,
      text,
      replyTo: `reply+${id}@${domain}`,
      headers: { 'Message-ID': messageId },
      attachments: attachments.map((file) => ({ filename: file.filename, content: file.content })),
    });
    if (sent.error) {
      await admin.from('messages').update({ send_status: 'failed', send_error: sent.error.message }).eq('id', message.id);
      return apiError('send_failed', sent.error.message, 502);
    }

    await admin.from('messages').update({ send_status: 'sent', resend_email_id: sent.data?.id ?? null }).eq('id', message.id);
    await admin
      .from('conversations')
      .update({
        status: 'in_progress',
        assigned_to: conversation.assigned_to ?? profile.id,
        last_message_direction: 'outbound',
        is_read: true,
      })
      .eq('id', id);
    await admin.from('conversations').update({ first_response_at: new Date().toISOString() }).eq('id', id).is('first_response_at', null);
    await admin.from('drafts').update({ status: 'sent', edited_by_human: true, sent_message_id: message.id }).eq('conversation_id', id).eq('status', 'pending');
    return Response.json({ ok: true });
  } catch (error) {
    return toErrorResponse(error);
  }
}
