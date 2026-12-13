import assert from 'node:assert/strict';
import test from 'node:test';
import { isHongKongMonday, isProductManual, matchSourceId, planDriveUpdate } from './drive-monday.ts';

test('Hong Kong Monday is recognised and Saturday is not', () => {
  assert.equal(isHongKongMonday(new Date('2026-12-07T00:30:00+08:00')), true);
  assert.equal(isHongKongMonday(new Date('2026-12-05T16:00:00+08:00')), false);
});

test('the first check records manuals and does not mark them changed', () => {
  const file = {
    id: 'file-1',
    name: '6 Coolfire Solar watch charger.md',
    modifiedTime: '2026-09-03T10:05:39.044Z',
    mimeType: 'text/markdown',
  };
  const plan = planDriveUpdate([file], []);
  assert.equal(plan.baseline, true);
  assert.equal(plan.changed.length, 0);
  assert.equal(plan.unchanged.length, 1);
});

test('a later Monday embeds only a manual whose modified time changed', () => {
  const same = {
    id: 'file-1',
    name: '6 Coolfire Solar watch charger.md',
    modifiedTime: '2026-09-03T10:05:39.044Z',
    mimeType: 'text/markdown',
  };
  const edited = { ...same, id: 'file-2', name: '11 Five Senses atomic talking watch.txt', modifiedTime: '2026-12-08T01:00:00.000Z', mimeType: 'text/plain' };
  const saved = [{ id: 'file-1', name: same.name, modifiedTime: same.modifiedTime, sourceId: 'source-1' }, { id: 'file-2', name: edited.name, modifiedTime: '2026-09-03T09:03:07.096Z', sourceId: null }];
  const plan = planDriveUpdate([same, edited, { id: 'doc', name: '01-project-overview', modifiedTime: '2026-12-08T01:00:00.000Z', mimeType: 'application/vnd.google-apps.document' }], saved);
  assert.equal(plan.baseline, false);
  assert.deepEqual(plan.changed.map((file) => file.id), ['file-2']);
  assert.deepEqual(plan.unchanged.map((file) => file.id), ['file-1']);
});

test('an existing source is recognised from its opening text', () => {
  const opening = 'CoolFire Solar Watch Charger Model SC2A uses a USB Type-C cable and a silicone cap.';
  assert.equal(matchSourceId(`Intro\n\n${opening}\nMore text`, [{ sourceId: 'solar', opening }]), 'solar');
  assert.equal(matchSourceId('A short note', [{ sourceId: 'solar', opening }]), null);
});

test('project documents and juice are not product manuals', () => {
  assert.equal(isProductManual('01-project-overview'), false);
  assert.equal(isProductManual('PROGRESS'), false);
  assert.equal(isProductManual('Opened juice storage'), false);
  assert.equal(isProductManual('CoolFire Solar Watch Charger (Model SC2A)'), true);
});
