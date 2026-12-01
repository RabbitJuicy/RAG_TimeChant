import { parseAddress, stripPlus, type InboundDecision } from '@/lib/email/skip-inbound';

export type MailboxMatch = { id: string; address: string; is_default: boolean };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function splitIds(value: string) {
  return value
    .split(/\s+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function headerValue(headers: Record<string, string>, name: string) {
  const found = Object.entries(headers).find(([key]) => key.toLowerCase() === name.toLowerCase());
  return found?.[1]?.trim() ?? '';
}

export function parseInbound(input: {
  from: InboundDecision & { action: 'accept' };
  to: string[];
  cc: string[];
  subject: string;
  text: string | null;
  html: string | null;
  headers: Record<string, string> | null;
  messageId: string;
  resendEmailId: string;
  createdAt: string;
  attachmentCount: number;
  mailboxes: MailboxMatch[];
  inboundDomain: string;
}) {
  const headers = input.headers ?? {};
  const domain = input.inboundDomain.toLowerCase();
  const addresses = [...input.to, ...input.cc].flatMap((value) => {
    const parsed = parseAddress(value);
    return parsed ? [stripPlus(parsed.address)] : [];
  });

  const hint = addresses.find((address) => address.startsWith('reply+') && address.endsWith(`@${domain}`));
  const hintId = hint?.slice('reply+'.length, hint.lastIndexOf('@')) ?? '';
  const conversationHint = UUID.test(hintId) ? hintId : null;

  const mailbox =
    input.mailboxes.find((box) => addresses.includes(box.address.toLowerCase())) ??
    input.mailboxes.find((box) => box.is_default) ??
    null;

  const inReplyTo = headerValue(headers, 'in-reply-to');
  const references = splitIds(headerValue(headers, 'references'));
  const threadIds = [...new Set([inReplyTo, ...references].filter(Boolean))];

  return {
    mailboxId: mailbox?.id ?? null,
    payload: {
      resend_email_id: input.resendEmailId,
      message_id: input.messageId || null,
      in_reply_to: inReplyTo || null,
      references_ids: references,
      thread_message_ids: threadIds,
      mailbox_id: mailbox?.id ?? null,
      conversation_hint: conversationHint,
      from_address: input.from.fromAddress,
      from_name: input.from.fromName,
      to_addresses: input.to,
      cc_addresses: input.cc,
      subject: input.subject,
      body_text: input.text,
      body_html: input.html,
      received_at: input.createdAt,
      has_attachments: input.attachmentCount > 0,
    },
  };
}
