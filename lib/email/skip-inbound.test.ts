import assert from 'node:assert/strict';
import test from 'node:test';
import { decideInbound, PERSONAL_FORWARD_ADDRESS } from './skip-inbound.ts';

test('a Chinese email is dropped', () => {
  const result = decideInbound({
    from: 'Ada Chan <ada@example.com>',
    headers: {},
    subject: '報價',
    text: '請報價五百件。',
  });
  assert.deepEqual(result, { action: 'skip', reason: 'chinese' });
});

test('a customer message is kept', () => {
  const result = decideInbound({
    from: 'Ada Chan <ada@example.com>',
    headers: {},
    text: 'Can I get a quote for the solar watch?',
  });
  assert.equal(result.action, 'accept');
  if (result.action === 'accept') assert.equal(result.fromAddress, 'ada@example.com');
});

test('social mail is dropped', () => {
  const result = decideInbound({
    from: 'Facebook <notification@facebookmail.com>',
    headers: {},
    text: 'You have a new notification',
  });
  assert.deepEqual(result, { action: 'skip', reason: 'social' });
});

test('promotional mail is dropped', () => {
  const result = decideInbound({
    from: 'News <news@brand.com>',
    headers: { Precedence: 'bulk', 'List-Unsubscribe': '<mailto:stop@brand.com>' },
    text: 'This week only',
  });
  assert.deepEqual(result, { action: 'skip', reason: 'promotional' });
});

test('a forwarded customer message keeps the original sender', () => {
  const result = decideInbound({
    from: `Ricky <${PERSONAL_FORWARD_ADDRESS}>`,
    headers: {},
    text: '---------- Forwarded message ---------\nFrom: Ada Chan <ada@example.com>\n\nPlease quote 500 units.',
  });
  assert.equal(result.action, 'accept');
  if (result.action === 'accept') {
    assert.equal(result.fromAddress, 'ada@example.com');
    assert.equal(result.fromName, 'Ada Chan');
  }
});

test('a personal mailbox message without a customer is dropped', () => {
  const result = decideInbound({
    from: PERSONAL_FORWARD_ADDRESS,
    headers: {},
    text: 'Lunch tomorrow?',
  });
  assert.deepEqual(result, { action: 'skip', reason: 'personal' });
});

test('a forwarded social message is dropped', () => {
  const result = decideInbound({
    from: PERSONAL_FORWARD_ADDRESS,
    headers: {},
    text: '---------- Forwarded message ---------\nFrom: Instagram <news@instagram.com>\n\nNew follower',
  });
  assert.deepEqual(result, { action: 'skip', reason: 'social' });
});
