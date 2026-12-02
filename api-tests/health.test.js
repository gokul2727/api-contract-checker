'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const base = process.env.BASE_URL;

test('GET /health returns ok', async () => {
  const res = await fetch(`${base}/health`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).status, 'ok');
});
