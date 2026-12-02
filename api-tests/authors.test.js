'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const base = process.env.BASE_URL;

// Written against version 1 of the contract.
test('GET /authors returns authors with a name and a bio', async () => {
  const res = await fetch(`${base}/authors`);
  assert.equal(res.status, 200);
  const authors = await res.json();
  assert.ok(authors.length > 0);
  for (const author of authors) {
    assert.equal(typeof author.name, 'string');
    assert.equal(typeof author.bio, 'string');
  }
});
