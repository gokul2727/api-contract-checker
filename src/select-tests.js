'use strict';

// Picks the test files that cover operations with changes.
function selectTests(changes, coverage) {
  const changedOps = [...new Set(changes.map((c) => c.operation))];
  const files = new Set();
  const uncovered = [];
  const byFile = {};
  for (const op of changedOps) {
    const covering = coverage[op];
    if (!covering || covering.length === 0) {
      uncovered.push(op);
      continue;
    }
    for (const f of covering) {
      files.add(f);
      (byFile[f] = byFile[f] || []).push(op);
    }
  }
  return { files: [...files].sort(), uncovered, byFile };
}

module.exports = { selectTests };
