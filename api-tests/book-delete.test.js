'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const base = process.env.BASE_URL;

// Written against version 1 of the contract.
test('DELETE /books/{id} removes a book', async () => {
  const res = await fetch(`${base}/books/2`, { method: 'DELETE' });
  assert.equal(res.status, 204);
});
