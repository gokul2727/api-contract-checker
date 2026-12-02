'use strict';

const ORDER = { breaking: 0, warning: 1, 'non-breaking': 2 };
const LABEL = { breaking: 'Breaking', warning: 'Warning', 'non-breaking': 'Non-breaking' };

function buildReport({ oldSpec, newSpec, changes, selection, results }) {
  const count = (s) => changes.filter((c) => c.severity === s).length;
  const lines = [];
  lines.push('# API contract change report');
  lines.push('');
  lines.push(`Compared **${oldSpec.info.title} ${oldSpec.info.version}** with **${newSpec.info.version}**.`);
  lines.push('');
  lines.push(`| Breaking | Warning | Non-breaking |`);
  lines.push(`| --- | --- | --- |`);
  lines.push(`| ${count('breaking')} | ${count('warning')} | ${count('non-breaking')} |`);
  lines.push('');

  lines.push('## Changes');
  lines.push('');
  if (changes.length === 0) {
    lines.push('No contract changes were found.');
  } else {
    lines.push('| Severity | Operation | Where | What changed |');
    lines.push('| --- | --- | --- | --- |');
    const sorted = [...changes].sort(
      (a, b) => ORDER[a.severity] - ORDER[b.severity] || a.operation.localeCompare(b.operation)
    );
    for (const c of sorted) lines.push(`| ${LABEL[c.severity]} | \`${c.operation}\` | ${c.location} | ${c.message} |`);
  }
  lines.push('');

  lines.push('## Selected tests');
  lines.push('');
  if (selection.files.length === 0) {
    lines.push('No existing tests cover the changed operations.');
  } else {
    for (const f of selection.files) lines.push(`- \`${f}\``);
  }
  lines.push('');

  if (selection.uncovered.length) {
    lines.push('## Changed operations with no tests');
    lines.push('');
    for (const op of selection.uncovered) lines.push(`- \`${op}\``);
    lines.push('');
  }

  if (results) {
    lines.push('## Test results');
    lines.push('');
    lines.push('| Test file | Result |');
    lines.push('| --- | --- |');
    for (const r of results) lines.push(`| \`${r.file}\` | ${r.passed ? 'Passed' : 'Failed'} |`);
    lines.push('');
    const failed = results.filter((r) => !r.passed);
    if (failed.length) {
      lines.push('### Likely affected by');
      lines.push('');
      for (const r of failed) {
        const ops = selection.byFile[r.file] || [];
        lines.push(`- \`${r.file}\`: ${ops.map((o) => `\`${o}\``).join(', ')}`);
      }
      lines.push('');
    }
  }

  const breaking = count('breaking');
  lines.push('## Decision needed');
  lines.push('');
  lines.push(
    breaking > 0
      ? `This release has ${breaking} breaking change${breaking === 1 ? '' : 's'}. A person should approve it, or ask for the API change to be reworked, before release.`
      : 'No breaking changes were found. A person should still review the warnings before release.'
  );
  lines.push('');
  return lines.join('\n');
}

module.exports = { buildReport };
