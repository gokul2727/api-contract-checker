'use strict';

const { spawn } = require('node:child_process');
const path = require('node:path');
const { createServer } = require('../demo-api/server');

// Starts the demo API on a free port and runs each selected test file with Node's test runner.
async function runTests(files) {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, resolve));
  const baseUrl = `http://localhost:${server.address().port}`;
  const root = path.join(__dirname, '..');
  const results = [];

  for (const file of files) {
    // Every file gets a fresh copy of the server state so tests do not affect each other.
    const fresh = createServer();
    await new Promise((resolve) => fresh.listen(0, resolve));
    const url = `http://localhost:${fresh.address().port}`;
    const passed = await new Promise((resolve) => {
      const child = spawn(process.execPath, ['--test', file], {
        cwd: root,
        env: { ...process.env, BASE_URL: url },
        stdio: 'ignore'
      });
      child.on('close', (code) => resolve(code === 0));
    });
    await new Promise((resolve) => fresh.close(resolve));
    results.push({ file, passed });
  }

  await new Promise((resolve) => server.close(resolve));
  return results;
}

module.exports = { runTests };
