import assert from 'node:assert/strict';
import test from 'node:test';
import { isHongKongMonday, isProductManual } from './drive-monday.ts';

test('Hong Kong Monday is recognised and Saturday is not', () => {
  assert.equal(isHongKongMonday(new Date('2026-12-07T00:30:00+08:00')), true);
  assert.equal(isHongKongMonday(new Date('2026-12-05T16:00:00+08:00')), false);
});

test('project documents and juice are not product manuals', () => {
  assert.equal(isProductManual('01-project-overview'), false);
  assert.equal(isProductManual('PROGRESS'), false);
  assert.equal(isProductManual('Opened juice storage'), false);
  assert.equal(isProductManual('CoolFire Solar Watch Charger (Model SC2A)'), true);
});
