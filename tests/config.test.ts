import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { loadTools, pickTools } from '../src/config';
import { project } from './helpers';

test('reads devtools.json and package.json scripts', () => {
  const dir = project({
    'devtools.json': {
      tools: {
        api: { command: 'npm run dev', description: 'API', port: 3000, cwd: 'api', env: { DEBUG: 1 } },
        short: 'echo hi',
      },
    },
    'package.json': { scripts: { test: 'node --test', build: 'tsc' } },
  });
  const tools = loadTools(dir);
  assert.deepEqual(tools.map((t) => t.name), ['api', 'short', 'npm:test', 'npm:build']);
  const api = tools[0];
  assert.equal(api.port, 3000);
  assert.equal(api.cwd, join(dir, 'api'));
  assert.deepEqual(api.env, { DEBUG: '1' });
  assert.equal(tools[1].command, 'echo hi');
  assert.equal(tools[2].command, 'npm run test');
  assert.equal(tools[2].source, 'package.json');
});

test('a folder with nothing gives no tools', () => {
  assert.deepEqual(loadTools(project({})), []);
});

test('bad config gives clear errors', () => {
  assert.throws(() => loadTools(project({ 'devtools.json': '{ nope' })), /Could not read/);
  assert.throws(() => loadTools(project({ 'devtools.json': {} })), /needs a "tools" object/);
  assert.throws(() => loadTools(project({ 'devtools.json': { tools: { a: {} } } })), /needs a "command"/);
  assert.throws(
    () => loadTools(project({ 'devtools.json': { tools: { a: { command: 'x', port: 70000 } } } })),
    /invalid "port"/
  );
});

test('pickTools finds tools by name, with or without npm:', () => {
  const tools = loadTools(project({ 'devtools.json': { tools: { api: 'x' } }, 'package.json': { scripts: { dev: 'y' } } }));
  assert.deepEqual(pickTools(tools, ['api', 'dev', 'npm:dev']).map((t) => t.name), ['api', 'npm:dev', 'npm:dev']);
  assert.throws(() => pickTools(tools, ['nope']), /Unknown tool "nope". Known tools: api, npm:dev/);
});
