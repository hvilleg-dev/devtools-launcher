import { spawn, ChildProcess } from 'node:child_process';
import { watch as fsWatch } from 'node:fs';
import type { Tool } from './config';

export interface Output {
  write(text: string): unknown;
}

export interface Watcher {
  close(): void;
}

export type WatchImpl = (root: string, onChange: (file: string) => void) => Watcher;

export interface RunOptions {
  /** Restart every tool when a file changes. */
  watch?: boolean;
  /** Folder to watch. Defaults to the current folder. */
  root?: string;
  out?: Output;
  color?: boolean;
  /** Stop everything when this signal aborts (Ctrl+C in the CLI). */
  signal?: AbortSignal;
  debounceMs?: number;
  watchImpl?: WatchImpl;
}

const COLORS = [36, 35, 33, 32, 34, 91];
const IGNORED = /(^|[\\/])(node_modules|\.git|dist|build|coverage|\.next)([\\/]|$)/;

export const defaultWatch: WatchImpl = (root, onChange) =>
  fsWatch(root, { recursive: true }, (_event, file) => {
    const name = file ? String(file) : '';
    if (name && !IGNORED.test(name)) onChange(name);
  });

function killTree(child: ChildProcess): void {
  if (child.exitCode !== null || child.signalCode !== null || child.pid === undefined) return;
  if (process.platform === 'win32') {
    spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    try {
      process.kill(-child.pid, 'SIGTERM');
    } catch {
      child.kill('SIGTERM');
    }
  }
}

/** Write a child's output line by line with a `[name]` prefix. */
function prefixer(out: Output, label: string): (chunk: Buffer | string) => void {
  let rest = '';
  return (chunk) => {
    const lines = (rest + chunk.toString()).split(/\r?\n/);
    rest = lines.pop() ?? '';
    for (const line of lines) out.write(`${label} ${line}\n`);
  };
}

/**
 * Start tools side by side with prefixed output. Without `watch`, resolves
 * when they have all exited, with the first non-zero exit code (or 0).
 * With `watch`, restarts them on file changes until `signal` aborts.
 */
export function runTools(tools: Tool[], options: RunOptions = {}): Promise<number> {
  const out = options.out ?? process.stdout;
  const width = Math.max(...tools.map((t) => t.name.length));
  const label = (tool: Tool, i: number) => {
    const text = `[${tool.name.padEnd(width)}]`;
    return options.color ? `\u001b[${COLORS[i % COLORS.length]}m${text}\u001b[0m` : text;
  };

  return new Promise((resolve) => {
    let children: ChildProcess[] = [];
    let running = 0;
    let exitCode = 0;
    let stopping = false;
    let restarting = false;
    let watcher: Watcher | undefined;
    let timer: NodeJS.Timeout | undefined;

    const finish = () => {
      if (timer) clearTimeout(timer);
      watcher?.close();
      resolve(exitCode);
    };

    const start = () => {
      children = tools.map((tool, i) => {
        const tag = label(tool, i);
        out.write(`${tag} $ ${tool.command}\n`);
        const child = spawn(tool.command, {
          cwd: tool.cwd,
          env: { ...process.env, ...tool.env },
          shell: true,
          detached: process.platform !== 'win32',
          stdio: ['ignore', 'pipe', 'pipe'],
        });
        running += 1;
        child.stdout?.on('data', prefixer(out, tag));
        child.stderr?.on('data', prefixer(out, tag));
        let settled = false;
        const settle = (code: number) => {
          if (settled) return;
          settled = true;
          running -= 1;
          if (!stopping && !restarting) {
            out.write(`${tag} exited with code ${code}\n`);
            if (code !== 0 && exitCode === 0) exitCode = code;
          }
          if (running === 0) {
            if (restarting) {
              restarting = false;
              start();
            } else if (stopping || !options.watch) {
              finish();
            }
          }
        };
        child.on('error', (err) => {
          out.write(`${tag} could not start: ${err.message}\n`);
          settle(1);
        });
        child.on('exit', (code, sig) => settle(code ?? (sig ? 1 : 0)));
        return child;
      });
    };

    const stopAll = () => children.forEach(killTree);

    options.signal?.addEventListener('abort', () => {
      stopping = true;
      if (running === 0) finish();
      else stopAll();
    });

    if (options.watch) {
      const root = options.root ?? process.cwd();
      watcher = (options.watchImpl ?? defaultWatch)(root, (file) => {
        if (stopping) return;
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          out.write(`Changed: ${file}. Restarting…\n`);
          if (running === 0) start();
          else {
            restarting = true;
            stopAll();
          }
        }, options.debounceMs ?? 300);
      });
    }

    start();
  });
}
