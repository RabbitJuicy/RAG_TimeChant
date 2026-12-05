import assert from 'node:assert/strict';
import test from 'node:test';
import { OFF_TOPIC_REPLY, driveChunks, knowledgeBlock, priceDraftOk, selectWritingModels, storageDraftOk, systemPrompt } from './draft-rules.ts';

test('the system prompt keeps the JSON word and the missing-fact mark', () => {
  const prompt = systemPrompt();
  assert.match(prompt, /JSON/);
  assert.match(prompt, /\[需確認：xxx\]/);
  assert.match(prompt, new RegExp(OFF_TOPIC_REPLY.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
});

test('a question with no Google Drive document match uses only the lock sentence', () => {
  assert.equal(
    OFF_TOPIC_REPLY,
    'This question is not related to our current matters. Please contact customer service. A customer service member will review it.',
  );
  assert.deepEqual(driveChunks([{ source_name: 'Opened juice storage', content: '3 days' }]), []);
  assert.equal(driveChunks([{ source_name: 'CoolFire Solar Watch Charger (Model SC2A)', content: 'USB' }]).length, 1);
});

test('writing models start with DeepSeek v4 or newer', () => {
  const models = selectWritingModels([
    'qwen/qwen3-max',
    'deepseek/deepseek-v3',
    'deepseek/deepseek-v4-flash',
    'z-ai/glm-4.6',
  ]);
  assert.deepEqual(models, ['deepseek/deepseek-v4-flash', 'qwen/qwen3-max', 'deepseek/deepseek-v3', 'z-ai/glm-4.6']);
});

test('the draft prompt tells the model to read the email pattern and content', () => {
  const prompt = systemPrompt();
  assert.match(prompt, /先讀 <customer_email> 同 <thread> 的寫法同內容/);
});

test('an empty knowledge list is marked as no material', () => {
  assert.equal(knowledgeBlock([]), '（冇相關資料）');
});

test('a storage draft may say 3 days and no other number', () => {
  assert.equal(storageDraftOk('Opened juice keeps for 3 days in the fridge.'), true);
  assert.equal(storageDraftOk('It keeps for 3 days, or 5 days if sealed.'), false);
});

test('a price draft must mark the missing price and must not state one', () => {
  assert.equal(priceDraftOk('The price for 500 bottles is [需確認：500 瓶的單價].'), true);
  assert.equal(priceDraftOk('The unit price is USD 12 per bottle.'), false);
  assert.equal(priceDraftOk('We can ship 500 bottles next week.'), false);
});
