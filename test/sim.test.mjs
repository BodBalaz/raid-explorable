import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, layout, photoStatus, summary, normalizeDrives, toleranceLabel } from '../js/sim.js';

const dead = (...ids) => new Set(ids);

test('layout: one stripe per photo, one block per drive where expected', () => {
  for (const level of ['0', '5', '6', '10']) {
    const rows = layout(level, level === '10' ? 4 : level === '6' ? 5 : 4, 8);
    assert.equal(rows.length, 8, level);
  }
});

test('layout: RAID 5 has exactly one parity block per row and it rotates', () => {
  const rows = layout('5', 4, 8);
  const parityAt = rows.map(r => r.findIndex(c => c && c.type === 'parity'));
  assert.deepEqual(parityAt, [3, 2, 1, 0, 3, 2, 1, 0]);
  for (const row of rows) {
    assert.equal(row.filter(c => c && c.type === 'data').length, 3);
    assert.equal(row.filter(c => c && c.type === 'parity').length, 1);
  }
});

test('layout: RAID 6 has two parity blocks and n-2 data blocks', () => {
  const rows = layout('6', 5, 8);
  for (const row of rows) {
    assert.equal(row.filter(c => c && c.type === 'data').length, 3);
    assert.equal(row.filter(c => c && c.type === 'parity').length, 1);
    assert.equal(row.filter(c => c && c.type === 'parity2').length, 1);
  }
});

test('layout: RAID 10 mirrors within pairs only', () => {
  const rows = layout('10', 4, 8);
  for (const row of rows) {
    assert.equal(row[0].type, 'data');
    assert.equal(row[1].type, 'mirror');
    assert.equal(row[0].pair, row[1].pair);
    assert.equal(row[2].pair, row[3].pair);
    assert.notEqual(row[0].pair, row[2].pair);
  }
});

test('capacity formulas', () => {
  const size = 4;
  const cases = [
    ['0', 4, 16], ['1', 2, 4], ['1', 4, 4],
    ['5', 4, 12], ['5', 6, 20], ['6', 5, 12], ['10', 4, 8], ['10', 6, 12],
  ];
  for (const [level, n, expected] of cases) {
    const s = summary({ level, n, size, photos: 8, dead: dead() });
    assert.equal(s.usable, expected, `${level}/${n}`);
    assert.equal(s.status, 'healthy');
  }
});

test('RAID 0: any single death breaks every photo', () => {
  for (const d of [0, 1, 2, 3]) {
    const { alive } = photoStatus('0', 4, 8, dead(d));
    assert.ok(alive.every(a => a === false), `drive ${d}`);
  }
});

test('RAID 1: survives every failure except the last drive', () => {
  assert.ok(photoStatus('1', 4, 8, dead(0)).alive.every(Boolean));
  assert.ok(photoStatus('1', 4, 8, dead(0, 1, 2)).alive.every(Boolean));
  assert.ok(photoStatus('1', 4, 8, dead(0, 1, 2, 3)).alive.every(a => a === false));
});

test('RAID 5: one death survives, two do not', () => {
  for (let d = 0; d < 4; d++) {
    assert.ok(photoStatus('5', 4, 8, dead(d)).alive.every(Boolean), `drive ${d}`);
  }
  assert.ok(photoStatus('5', 4, 8, dead(0, 1)).alive.every(a => a === false));
});

test('RAID 6: two deaths survive, three do not', () => {
  assert.ok(photoStatus('6', 5, 8, dead(0, 1)).alive.every(Boolean));
  assert.ok(photoStatus('6', 5, 8, dead(1, 4)).alive.every(Boolean));
  assert.ok(photoStatus('6', 5, 8, dead(0, 1, 2)).alive.every(a => a === false));
});

test('RAID 10: one per pair survives, both in a pair does not', () => {
  assert.ok(photoStatus('10', 4, 8, dead(0, 2)).alive.every(Boolean));
  assert.ok(photoStatus('10', 4, 8, dead(1, 3)).alive.every(Boolean), 'both mirrors gone is still fine');
  assert.ok(photoStatus('10', 4, 8, dead(0, 1)).alive.every(a => a === false));
  assert.ok(photoStatus('10', 4, 8, dead(2, 3)).alive.every(a => a === false));
});

test('status moves healthy -> degraded -> failed', () => {
  assert.equal(summary({ level: '5', n: 4, size: 4, photos: 8, dead: dead() }).status, 'healthy');
  assert.equal(summary({ level: '5', n: 4, size: 4, photos: 8, dead: dead(2) }).status, 'degraded');
  assert.equal(summary({ level: '5', n: 4, size: 4, photos: 8, dead: dead(2, 3) }).status, 'failed');
});

test('normalizeDrives respects minimums and the RAID 10 even step', () => {
  assert.equal(normalizeDrives('5', 2), 3);
  assert.equal(normalizeDrives('6', 3), 4);
  assert.equal(normalizeDrives('10', 5), 4);
  assert.equal(normalizeDrives('10', 7), 6);
  assert.equal(normalizeDrives('0', 99), 8);
});

test('tolerance labels are human readable', () => {
  assert.equal(toleranceLabel('0', 4), 'none');
  assert.equal(toleranceLabel('5', 4), '1 drive');
  assert.equal(toleranceLabel('6', 5), '2 drives');
  assert.equal(toleranceLabel('10', 4), '1 per mirror pair');
  assert.equal(toleranceLabel('1', 3), '2 drives (n-way mirror)');
});

test('every level has a spec', () => {
  for (const id of ['none', '0', '1', '5', '6', '10']) {
    assert.ok(LEVELS[id], id);
  }
});
