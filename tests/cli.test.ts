import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createServer, AddressInfo } from 'node:net';
import { main, VERSION } from '../src/cli';
import { echo, project, sink } from './helpers';

async function cli(args: string[], cwd: string) {
  const out = sink();
  const err = sink();
  const code = await main(args, { cwd, out, err });
  return { code, out: out.text, err: err.text };
}

test('version and help', async () => {
  const dir = project({});
  assert.match((await cli(['--version'], dir)).out, /^\d+\.\d+\.\d+\n$/);
  const pkg = JSON.parse(readFileSync(join(__dirname, '..', '..', 'package.json'), 'utf8'));
  assert.equal(VERSION, pkg.version);
  assert.match((await cli(['--help'], dir)).out, /Usage:/);
  assert.equal((await cli([], dir)).code, 2);
});

test('list shows tools, or how to start', async () => {
  const empty = await cli(['list'], project({}));
  assert.match(empty.out, /No tools found/);
  const dir = project({ 'devtools.json': { tools: { api: { command: 'npm run dev', description: 'API server', port: 3000 } } } });
  assert.match((await cli(['list'], dir)).out, /api\s+API server\s+port 3000/);
});

test('init creates devtools.json and does not overwrite it', async () => {
  const dir = project({});
  assert.equal((await cli(['init'], dir)).code, 0);
  assert.ok(existsSync(join(dir, 'devtools.json')));
  const again = await cli(['init'], dir);
  assert.equal(again.code, 1);
  assert.match(again.err, /already exists/);
  assert.equal((await cli(['init', '--force'], dir)).code, 0);
});

test('run starts the named tools', async () => {
  const dir = project({ 'devtools.json': { tools: { hello: echo('hi from tool') } } });
  const res = await cli(['run', 'hello'], dir);
  assert.equal(res.code, 0);
  assert.match(res.out, /\[hello\] hi from tool/);
});

test('run with an unknown tool fails clearly', async () => {
  const res = await cli(['run', 'nope'], project({}));
  assert.equal(res.code, 1);
  assert.match(res.err, /Unknown tool "nope"/);
  assert.equal((await cli(['run'], project({}))).code, 2);
});

test('port checks given ports and the ports in devtools.json', async () => {
  const server = createServer().listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const port = (server.address() as AddressInfo).port;
  try {
    const dir = project({ 'devtools.json': { tools: { api: { command: 'x', port } } } });
    assert.match((await cli(['port', String(port)], dir)).out, new RegExp(`${port}\\s+in use`));
    assert.match((await cli(['inspect'], dir)).out, new RegExp(`${port} \\(api\\)\\s+in use`));
  } finally {
    await new Promise((r) => server.close(r));
  }
  assert.equal((await cli(['port', 'abc'], project({}))).code, 2);
  assert.equal((await cli(['port'], project({}))).code, 2);
});

test('unknown commands and options exit with code 2', async () => {
  assert.equal((await cli(['explode'], project({}))).code, 2);
  assert.equal((await cli(['list', '--nope'], project({}))).code, 2);
});
