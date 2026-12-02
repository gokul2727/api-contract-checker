'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const base = process.env.BASE_URL;

test('GET /books/{id} returns the requested book', async () => {
  const res = await fetch(`${base}/books/1`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).id, 1);
});

test('GET /books/{id} returns 404 for an unknown book', async () => {
  const res = await fetch(`${base}/books/9999`);
  assert.equal(res.status, 404);
});
