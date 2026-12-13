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

function headerAddresses(value: string) {
  return value.split(/[\s,]+/).flatMap((part) => {
    const parsed = parseAddress(part.trim());
    return parsed ? [stripPlus(parsed.address)] : [];
  });
}

function matchMailbox(mailboxes: MailboxMatch[], addresses: string[], skipDomain?: string) {
  for (const address of addresses) {
    if (skipDomain && address.endsWith(`@${skipDomain}`)) continue;
    const found = mailboxes.find((box) => box.address.toLowerCase() === address);
    if (found) return found;
  }
  return null;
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
  const received = [...input.to, ...input.cc].flatMap((value) => {
    const parsed = parseAddress(value);
    return parsed ? [parsed.address] : [];
  });
  const addresses = received.map((address) => stripPlus(address));

  const hint = received.find((address) => address.startsWith('reply+') && address.endsWith(`@${domain}`));
  const hintId = hint?.slice('reply+'.length, hint.lastIndexOf('@')) ?? '';
  const conversationHint = UUID.test(hintId) ? hintId : null;

  const headerRecipients = [
    headerValue(headers, 'to'),
    headerValue(headers, 'cc'),
    headerValue(headers, 'delivered-to'),
    headerValue(headers, 'x-forwarded-for'),
  ].flatMap(headerAddresses);
  const mailbox =
    matchMailbox(input.mailboxes, headerRecipients, domain) ??
    matchMailbox(input.mailboxes, addresses) ??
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
