import test from 'node:test';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { runTools, WatchImpl } from '../src/runner';
import type { Tool } from '../src/config';
import { echo, sink } from './helpers';

const tool = (name: string, command: string): Tool => ({
  name,
  description: name,
  command,
  cwd: tmpdir(),
  env: {},
  source: 'devtools.json',
});

test('runs tools side by side with labeled output', async () => {
  const out = sink();
  const code = await runTools([tool('api', echo('hello api')), tool('web', echo('hello web'))], { out });
  assert.equal(code, 0);
  assert.match(out.text, /\[api\] hello api/);
  assert.match(out.text, /\[web\] hello web/);
  assert.match(out.text, /\[api\] exited with code 0/);
});

test('returns the exit code of a failing tool', async () => {
  const out = sink();
  const code = await runTools([tool('ok', echo('fine')), tool('bad', echo('broken', 3))], { out });
  assert.equal(code, 3);
  assert.match(out.text, /\[bad\s*\] exited with code 3/);
});

test('passes the tool environment', async () => {
  const out = sink();
  const t = tool('env', `node -e "console.log('value=' + process.env.DTL_TEST)"`);
  t.env = { DTL_TEST: 'from-config' };
  await runTools([t], { out });
  assert.match(out.text, /value=from-config/);
});

test('watch mode restarts the tools on a change and stops on abort', async () => {
  const out = sink();
  let trigger: (file: string) => void = () => undefined;
  let closed = false;
  const watchImpl: WatchImpl = (_root, onChange) => {
    trigger = onChange;
    return {
      close: () => {
        closed = true;
      },
    };
  };
  const controller = new AbortController();
  const done = runTools([tool('job', echo('run'))], {
    out,
    watch: true,
    watchImpl,
    signal: controller.signal,
    debounceMs: 10,
  });

  const waitFor = async (pattern: RegExp, count: number) => {
    for (let i = 0; i < 400; i += 1) {
      if ((out.text.match(pattern) ?? []).length >= count) return;
      await new Promise((r) => setTimeout(r, 25));
    }
    throw new Error(`Timed out waiting for ${pattern}\n${out.text}`);
  };

  await waitFor(/\[job\] run/g, 1);
  trigger('src/index.ts');
  await waitFor(/\[job\] run/g, 2);
  assert.match(out.text, /Changed: src\/index.ts\. Restarting/);
  controller.abort();
  assert.equal(await done, 0);
  assert.equal(closed, true);
});

test('a command that cannot start reports a non-zero code', async () => {
  const out = sink();
  const code = await runTools([tool('ghost', 'this-command-does-not-exist-12345')], { out });
  assert.notEqual(code, 0);
});
