'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const base = process.env.BASE_URL;

// Written against version 1 of the contract.
test('GET /books returns a list of books with numeric prices', async () => {
  const res = await fetch(`${base}/books`);
  assert.equal(res.status, 200);
  const books = await res.json();
  assert.ok(Array.isArray(books) && books.length > 0);
  for (const book of books) assert.equal(typeof book.price, 'number');
});
