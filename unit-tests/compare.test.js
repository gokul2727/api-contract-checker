'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { compareSpecs } = require('../src/compare');
const { selectTests } = require('../src/select-tests');

const load = (name) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'specs', name), 'utf8'));
const v1 = load('bookshop-v1.json');
const v2 = load('bookshop-v2.json');
const changes = compareSpecs(v1, v2);
const has = (severity, operation, text) =>
  changes.some((c) => c.severity === severity && c.operation === operation && `${c.location} ${c.message}`.includes(text));

test('identical specs produce no changes', () => {
  assert.deepEqual(compareSpecs(v1, v1), []);
});

test('removed endpoint is breaking', () => {
  assert.ok(has('breaking', 'DELETE /books/{id}', 'removed'));
});

test('new required query parameter is breaking', () => {
  assert.ok(has('breaking', 'GET /books', 'region'));
});

test('new required request field is breaking', () => {
  assert.ok(has('breaking', 'POST /books', 'isbn'));
});

test('removed request enum value is breaking', () => {
  assert.ok(has('breaking', 'POST /books', 'ebook'));
});

test('response type change is breaking', () => {
  assert.ok(has('breaking', 'GET /books', 'from number to string'));
});

test('removed response field is breaking', () => {
  assert.ok(has('breaking', 'GET /authors', 'bio'));
});

test('new endpoint and new response field are non-breaking', () => {
  assert.ok(has('non-breaking', 'GET /books/{id}/reviews', 'added'));
  assert.ok(has('non-breaking', 'GET /books', 'rating'));
});

test('unchanged operation is not reported', () => {
  assert.ok(!changes.some((c) => c.operation === 'GET /health'));
});

test('only tests for changed operations are selected', () => {
  const coverage = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'api-tests', 'coverage.json'), 'utf8'));
  const selection = selectTests(changes, coverage);
  assert.ok(!selection.files.includes('api-tests/health.test.js'));
  assert.ok(selection.files.includes('api-tests/book-delete.test.js'));
  assert.deepEqual(selection.uncovered, ['GET /books/{id}/reviews']);
});
