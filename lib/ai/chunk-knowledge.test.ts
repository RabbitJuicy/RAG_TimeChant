import assert from 'node:assert/strict';
import test from 'node:test';
import { chunkKnowledge } from './chunk-knowledge.ts';

test('blank text produces no chunks', () => {
  assert.deepEqual(chunkKnowledge('  \n\t '), []);
});

test('a short note stays in one chunk', () => {
  assert.deepEqual(chunkKnowledge('Keep opened juice in the fridge for 3 days.'), [
    'Keep opened juice in the fridge for 3 days.',
  ]);
});

test('a long note splits near a sentence and stays within the limit', () => {
  const sentence = 'Store sealed bottles away from sunlight. ';
  const text = sentence.repeat(40);
  const chunks = chunkKnowledge(text);
  assert.ok(chunks.length > 1);
  for (const chunk of chunks) assert.ok(chunk.length <= 500);
  assert.match(chunks[0], /sunlight\.$/);
});
