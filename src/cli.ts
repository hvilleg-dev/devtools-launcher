#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { CONFIG_FILE, SAMPLE_CONFIG, loadTools, pickTools } from './config';
import { checkPort } from './ports';
import { runTools, Output, WatchImpl } from './runner';

export interface CliIO {
  cwd?: string;
  out?: Output;
  err?: Output;
  color?: boolean;
  signal?: AbortSignal;
  watchImpl?: WatchImpl;
}

function readVersion(): string {
  let dir = __dirname;
  for (let i = 0; i < 4; i += 1) {
    const file = join(dir, 'package.json');
    if (existsSync(file)) {
      const pkg = JSON.parse(readFileSync(file, 'utf8')) as { name?: string; version?: string };
      if (pkg.name === 'devtools-launcher' && pkg.version) return pkg.version;
    }
    dir = dirname(dir);
  }
  return 'unknown';
}

export const VERSION = readVersion();

export const HELP = `devtools-launcher ${VERSION}

Start the tools your project needs (servers, watchers, databases) from one
terminal, with each tool's output labeled. Tools come from devtools.json and
from the scripts in package.json.

Usage:
  devtools-launcher list                       Show the tools of this folder
  devtools-launcher run <tool> [tool...]       Start one or more tools side by side
  devtools-launcher run <tool> --watch         Restart when a file changes
  devtools-launcher port <port> [port...]      Check whether something listens on a port
  devtools-launcher port                       Check the ports of the tools in devtools.json
  devtools-launcher init                       Create a sample devtools.json

Options:
  -w, --watch     Restart the tools when a file changes (run)
  -f, --force     Overwrite devtools.json (init)
  -h, --help      Show this help
  -v, --version   Show the version

package.json scripts are available as npm:<script>, or just <script>.
Example: devtools-launcher run api npm:test --watch
`;

class UsageError extends Error {}

/** Run the CLI and return the exit code. */
export async function main(argv: string[], io: CliIO = {}): Promise<number> {
  const out = io.out ?? process.stdout;
  const err = io.err ?? process.stderr;
  const cwd = io.cwd ?? process.cwd();
  const flags = new Set(argv.filter((a) => a.startsWith('-')));
  const args = argv.filter((a) => !a.startsWith('-'));
  const [command, ...rest] = args;

  try {
    for (const flag of flags) {
      if (!['-h', '--help', '-v', '--version', '-w', '--watch', '-f', '--force'].includes(flag)) {
        throw new UsageError(`Unknown option: ${flag}`);
      }
    }
    if (flags.has('-v') || flags.has('--version')) {
      out.write(`${VERSION}\n`);
      return 0;
    }
    if (flags.has('-h') || flags.has('--help') || !command) {
      if (!command && !flags.size) {
        err.write(HELP);
        return 2;
      }
      out.write(HELP);
      return 0;
    }

    switch (command) {
      case 'list': {
        const tools = loadTools(cwd);
        if (tools.length === 0) {
          out.write(`No tools found. Run "devtools-launcher init" to create ${CONFIG_FILE}.\n`);
          return 0;
        }
        const width = Math.max(...tools.map((t) => t.name.length));
        const descWidth = Math.max(...tools.map((t) => t.description.length));
        for (const tool of tools) {
          const port = tool.port ? `  port ${tool.port}` : '';
          out.write(`  ${tool.name.padEnd(width)}  ${tool.description.padEnd(port ? descWidth : 0)}${port}\n`.replace(/\s+\n$/, '\n'));
        }
        return 0;
      }
      case 'run': {
        if (rest.length === 0) throw new UsageError('Name at least one tool to run.');
        const tools = pickTools(loadTools(cwd), rest);
        const controller = new AbortController();
        const signal = io.signal ?? controller.signal;
        const onSigint = () => controller.abort();
        if (!io.signal) process.once('SIGINT', onSigint);
        try {
          return await runTools(tools, {
            watch: flags.has('-w') || flags.has('--watch'),
            root: cwd,
            out,
            color: io.color,
            signal,
            watchImpl: io.watchImpl,
          });
        } finally {
          process.removeListener('SIGINT', onSigint);
        }
      }
      case 'port':
      case 'inspect': {
        let ports = rest.map((p) => {
          const n = Number(p);
          if (!Number.isInteger(n) || n <= 0 || n >= 65536) throw new UsageError(`Invalid port: ${p}`);
          return n;
        });
        const named = new Map<number, string>();
        if (ports.length === 0) {
          for (const tool of loadTools(cwd)) if (tool.port) named.set(tool.port, tool.name);
          ports = [...named.keys()];
          if (ports.length === 0) throw new UsageError(`Give a port, or add "port" to the tools in ${CONFIG_FILE}.`);
        }
        for (const port of ports) {
          const status = await checkPort(port);
          const who = named.has(port) ? ` (${named.get(port)})` : '';
          out.write(status.open ? `  ${port}${who}  in use, answering on ${status.host}\n` : `  ${port}${who}  free\n`);
        }
        return 0;
      }
      case 'init': {
        const file = join(cwd, CONFIG_FILE);
        if (existsSync(file) && !(flags.has('-f') || flags.has('--force'))) {
          throw new Error(`${CONFIG_FILE} already exists. Use --force to overwrite it.`);
        }
        writeFileSync(file, `${JSON.stringify(SAMPLE_CONFIG, null, 2)}\n`, 'utf8');
        out.write(`Created ${CONFIG_FILE}. Edit the commands, then run "devtools-launcher list".\n`);
        return 0;
      }
      default:
        throw new UsageError(`Unknown command: ${command}`);
    }
  } catch (e) {
    if (e instanceof UsageError) {
      err.write(`Error: ${e.message}\n\n${HELP}`);
      return 2;
    }
    err.write(`Error: ${(e as Error).message}\n`);
    return 1;
  }
}

if (require.main === module) {
  const color = Boolean(process.stdout.isTTY) && !process.env.NO_COLOR;
  main(process.argv.slice(2), { color }).then(
    (code) => {
      process.exitCode = code;
    },
    (e) => {
      process.stderr.write(`Error: ${(e as Error).message}\n`);
      process.exitCode = 1;
    }
  );
}
