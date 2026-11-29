// Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catchUpHole } from './scoring.js';

const round = (scores, hole = 0) => ({ pars: [4, 3, 5, 4], hole, scores });

test('a phone opening a round goes to the hole the others have reached', () => {
  // Nobody has scored yet: first hole.
  assert.equal(catchUpHole(round([[null, null, null, null], [null, null, null, null]])), 0);
  // Both scored holes 1 and 2: on to hole 3.
  assert.equal(catchUpHole(round([[4, 3, null, null], [5, 3, null, null]])), 2);
  // Only one player scored on hole 3 so far: stay on hole 3 to finish it.
  assert.equal(catchUpHole(round([[4, 3, 5, null], [5, 3, null, null]])), 2);
});

test('it never moves a phone backwards or past the last hole', () => {
  // This phone was already ahead (someone went back to fix a score).
  assert.equal(catchUpHole(round([[4, null, null, null], [4, null, null, null]], 3)), 3);
  // Every hole scored: stay on the last hole.
  assert.equal(catchUpHole(round([[4, 3, 5, 4], [4, 3, 5, 4]])), 3);
});
