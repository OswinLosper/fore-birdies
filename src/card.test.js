import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mark, nines, headline } from './card.js';

const round = (over) => ({
  course: 'Test', format: 'stroke', pars: [4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4],
  si: Array(18).fill(null), hcps: null, players: ['A', 'B'], scores: { 0: Array(18).fill(null), 1: Array(18).fill(null) }, ...over,
});

test('marks follow strokes against par', () => {
  assert.equal(mark(null, 4), 'none');
  assert.equal(mark(2, 4), 'circle2');
  assert.equal(mark(1, 3), 'circle2');
  assert.equal(mark(3, 4), 'circle');
  assert.equal(mark(4, 4), 'par');
  assert.equal(mark(5, 4), 'square');
  assert.equal(mark(6, 4), 'square2');
  assert.equal(mark(9, 4), 'square2');
});

test('holes come in rows of nine with their totals', () => {
  const r = round();
  r.scores[0] = r.pars.map((p) => p + 1);
  const rows = nines(r, 0);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].holes.length, 9);
  assert.equal(rows[0].total, 36 + 9);
  assert.equal(rows[1].holes[0].n, 10);
  const nine = round({ pars: [4, 4, 4, 4, 4, 4, 4, 4, 4], scores: { 0: [4, 5, null, 4, 4, 4, 4, 4, 4] } });
  assert.equal(nines(nine, 0).length, 1);
  assert.equal(nines(nine, 0)[0].total, 33);
});

test('Stableford rows and headline count points', () => {
  const r = round({ format: 'stableford' });
  r.scores[0] = r.pars.slice();
  assert.equal(nines(r, 0)[0].total, 18);
  assert.deepEqual(headline(r, 0), { big: '36', unit: 'pts', small: '72 strokes' });
});

test('stroke play headline shows strokes and to par', () => {
  const r = round();
  r.scores[0] = r.pars.map((p) => p + 1);
  assert.deepEqual(headline(r, 0), { big: '90', unit: '', small: '+18' });
});

test('stat lines under your card', async () => {
  const { statLines } = await import('./card.js');
  const r = round();
  r.scores[0] = [5, 6, 5, 6, 3, 5, 5, 5, 7, 5, 6, 7, 5, 5, 3, 6, 4, 4];
  r.si = [7, 3, 15, 1, 11, 5, 17, 9, 13, 8, 4, 16, 2, 12, 6, 18, 10, 14];
  const [counts, avgs] = statLines(r, 0);
  assert.equal(counts, '3 Birdies   ·   3 Pars   ·   5 Bogeys   ·   7 Doubles+');
  assert.equal(avgs, 'Par 3s 5.8   ·   Par 4s 4.9   ·   Par 5s 5.0   ·   Best hole 15');
});
