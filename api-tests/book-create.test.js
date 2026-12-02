'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const base = process.env.BASE_URL;

// Written against version 1 of the contract.
test('POST /books creates a book from title, author and price', async () => {
  const res = await fetch(`${base}/books`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Contract Testing', author: 'C. Tester', price: 299 })
  });
  assert.equal(res.status, 201);
  assert.equal((await res.json()).title, 'Contract Testing');
});
