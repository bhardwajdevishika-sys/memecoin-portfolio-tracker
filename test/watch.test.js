import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../cli.js', import.meta.url));
const fx = JSON.parse(readFileSync(new URL('./fixtures.json', import.meta.url), 'utf8'));

test('--watch --json prints JSON snapshots without clearing the screen', { timeout: 30000 }, async () => {
  const server = createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ data: fx['wallet-holdings'] }));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const env = { ...process.env, MEMECOINAPI_URL: `http://127.0.0.1:${port}`, MEMECOINAPI_KEY: 'c2a_test' };
  const child = spawn(process.execPath, [cli, 'AEjQP2gxyVrrtJqUw5dCoNLgfjXhoTreJY8sTKar6dPv', '--watch', '--json'], { env });
  let stdout = '';
  let stderr = '';
  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stdout.on('data', (d) => { stdout += d; });
  child.stderr.on('data', (d) => { stderr += d; });
  try {
    // The first snapshot is one newline-terminated line. Fail fast if the CLI exits or stays silent.
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('timed out waiting for a snapshot; stderr: ' + stderr)), 15000);
      const onData = () => { if (stdout.includes('\n')) { clearTimeout(timer); resolve(); } };
      child.stdout.on('data', onData);
      child.once('exit', (code, signal) => {
        clearTimeout(timer);
        reject(new Error(`CLI exited (code ${code}, signal ${signal}) before printing a snapshot; stderr: ${stderr}`));
      });
    });
  } finally {
    // Stop the watcher we started, if it is still running, then close the mock API.
    if (child.exitCode === null && child.signalCode === null) {
      child.kill();
      await once(child, 'exit');
    }
    await new Promise((r) => server.close(r));
  }

  assert.doesNotMatch(stdout, /\x1b\[/, 'watch output must not contain ANSI clear sequences');
  const snapshot = JSON.parse(stdout.split('\n')[0]);
  assert.equal(snapshot.wallet, fx['wallet-holdings'].wallet);
  assert.ok(Array.isArray(snapshot.holdings));
});
