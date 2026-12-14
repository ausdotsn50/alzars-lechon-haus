// Which pages the build has, and which it must not have.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pageExists } from './site.mjs';

test('the /order-paths/ test page is not in the build', () => {
  assert.equal(pageExists('/order-paths/'), false);
});
