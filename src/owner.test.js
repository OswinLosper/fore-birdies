import test from 'node:test';
import assert from 'node:assert/strict';
import { isOwner } from './owner.js';

test('only the owner email counts, in any case', async () => {
  assert.equal(await isOwner({ email: ' OswinLosper@Gmail.com ' }), true);
  assert.equal(await isOwner({ email: 'someone@example.com' }), false);
  assert.equal(await isOwner({ email: null, guest: true }), false);
  assert.equal(await isOwner(null), false);
});
