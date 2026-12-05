import assert from 'node:assert/strict';
import test from 'node:test';
import { junkKeywordError, matchingJunkKeyword, normalizeJunkKeyword, readKeywordList } from './junk-rules.ts';

test('a keyword match is case insensitive', () => {
  assert.equal(matchingJunkKeyword('You won the Lottery prize', ['lottery']), 'lottery');
  assert.equal(matchingJunkKeyword('Please quote the solar charger', ['lottery']), null);
});

test('a keyword must be 2 to 40 plain characters', () => {
  assert.equal(normalizeJunkKeyword('  Free  Money '), 'free money');
  assert.equal(junkKeywordError('a'), 'Use 2 to 40 characters');
  assert.equal(junkKeywordError('free money'), null);
  assert.equal(junkKeywordError('click<script>'), 'Use letters, numbers, and spaces');
});

test('stored keywords ignore broken text', () => {
  assert.deepEqual(readKeywordList('{"keywords":["Lottery","a","lottery"]}'), ['lottery']);
  assert.deepEqual(readKeywordList('not json'), []);
});
