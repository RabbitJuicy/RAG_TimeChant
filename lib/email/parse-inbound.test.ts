import assert from 'node:assert/strict';
import test from 'node:test';
import { parseInbound } from './parse-inbound.ts';

const mailbox = { id: 'mb-support', address: 'support@cs.rabbitjuicy.com', is_default: true };
const sales = { id: 'mb-sales', address: 'sales@cs.rabbitjuicy.com', is_default: false };

function inbound(overrides: Partial<Parameters<typeof parseInbound>[0]> = {}) {
  return parseInbound({
    from: { action: 'accept', fromAddress: 'ada@example.com', fromName: 'Ada Chan' },
    to: ['Support <support@cs.rabbitjuicy.com>'],
    cc: [],
    subject: 'Quote',
    text: 'Please quote 500 units.',
    html: null,
    headers: {},
    messageId: '<new@example.com>',
    resendEmailId: 're_1',
    createdAt: '2026-12-03T00:00:00.000Z',
    attachmentCount: 0,
    mailboxes: [sales, mailbox],
    inboundDomain: 'cs.rabbitjuicy.com',
    ...overrides,
  });
}

test('a plus tag still matches the mailbox', () => {
  const parsed = inbound({ to: ['Sales <sales+shop@cs.rabbitjuicy.com>'] });
  assert.equal(parsed.mailboxId, 'mb-sales');
});

test('an unknown address uses the default mailbox', () => {
  const parsed = inbound({ to: ['Other <other@example.com>'] });
  assert.equal(parsed.mailboxId, 'mb-support');
});

test('reply plus address keeps the conversation id', () => {
  const id = '11111111-1111-4111-8111-111111111111';
  const parsed = inbound({ to: [`Team <reply+${id}@cs.rabbitjuicy.com>`] });
  assert.equal(parsed.payload.conversation_hint, id);
  assert.equal(parsed.mailboxId, 'mb-support');
});

test('an invalid reply plus address is not a conversation hint', () => {
  const parsed = inbound({ to: ['Team <reply+not-a-uuid@cs.rabbitjuicy.com>'] });
  assert.equal(parsed.payload.conversation_hint, null);
});

test('threading headers are split and deduplicated', () => {
  const parsed = inbound({
    headers: {
      'In-Reply-To': '<a@example.com>',
      References: '<a@example.com> <b@example.com>',
    },
  });
  assert.deepEqual(parsed.payload.thread_message_ids, ['<a@example.com>', '<b@example.com>']);
  assert.equal(parsed.payload.in_reply_to, '<a@example.com>');
});
