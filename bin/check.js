#!/usr/bin/env node
'use strict';

// Usage: node bin/check.js <old-spec.json> <new-spec.json> [--run] [--out report.md]
// Exit code 1 means breaking changes were found, so CI can block the release for review.

const fs = require('node:fs');
const path = require('node:path');
const { compareSpecs } = require('../src/compare');
const { selectTests } = require('../src/select-tests');
const { runTests } = require('../src/run-tests');
const { buildReport } = require('../src/report');

async function main() {
  const args = process.argv.slice(2);
  const files = args.filter((a) => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--out');
  const run = args.includes('--run');
  const outIndex = args.indexOf('--out');
  const outFile = outIndex >= 0 ? args[outIndex + 1] : null;

  if (files.length < 2) {
    console.error('Usage: node bin/check.js <old-spec.json> <new-spec.json> [--run] [--out report.md]');
    process.exit(2);
  }

  const oldSpec = JSON.parse(fs.readFileSync(files[0], 'utf8'));
  const newSpec = JSON.parse(fs.readFileSync(files[1], 'utf8'));
  const coverage = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'api-tests', 'coverage.json'), 'utf8'));

  const changes = compareSpecs(oldSpec, newSpec);
  const selection = selectTests(changes, coverage);
  const results = run ? await runTests(selection.files) : null;

  const report = buildReport({ oldSpec, newSpec, changes, selection, results });
  if (outFile) fs.writeFileSync(outFile, report);
  else console.log(report);

  const breaking = changes.filter((c) => c.severity === 'breaking').length;
  console.error(`Breaking: ${breaking}, selected test files: ${selection.files.length}`);
  process.exit(breaking > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
