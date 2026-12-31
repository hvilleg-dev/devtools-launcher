import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer, AddressInfo } from 'node:net';
import { checkPort } from '../src/ports';

test('an open port is reported as in use, a closed one as free', async () => {
  const server = createServer().listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const port = (server.address() as AddressInfo).port;
  const open = await checkPort(port);
  assert.deepEqual(open, { port, open: true, host: '127.0.0.1' });
  await new Promise((r) => server.close(r));
  const closed = await checkPort(port);
  assert.equal(closed.open, false);
});

test('invalid ports are rejected', async () => {
  await assert.rejects(checkPort(0), /Invalid port/);
  await assert.rejects(checkPort(70000), /Invalid port/);
});
