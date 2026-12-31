import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export interface Tool {
  name: string;
  description: string;
  command: string;
  /** Folder to run in, relative to the project folder. */
  cwd: string;
  /** Port the tool listens on, used by `devtools-launcher port`. */
  port?: number;
  env: Record<string, string>;
  /** Where the tool came from. */
  source: 'devtools.json' | 'package.json';
}

export const CONFIG_FILE = 'devtools.json';

export const SAMPLE_CONFIG = {
  tools: {
    api: { command: 'npm run dev', description: 'API server', port: 3000 },
    web: { command: 'npm start', description: 'Web app', cwd: 'web', port: 5173 },
    db: { command: 'docker compose up db', description: 'Local database', port: 5432 },
  },
};

interface RawTool {
  command?: unknown;
  description?: unknown;
  cwd?: unknown;
  port?: unknown;
  env?: unknown;
}

function readJson(file: string): unknown {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (err) {
    throw new Error(`Could not read ${file}: ${(err as Error).message}`);
  }
}

function parseTool(name: string, raw: RawTool, root: string): Tool {
  if (typeof raw === 'string') raw = { command: raw };
  if (!raw || typeof raw !== 'object') throw new Error(`Tool "${name}" in ${CONFIG_FILE} must be an object or a command string`);
  if (typeof raw.command !== 'string' || raw.command.trim() === '') {
    throw new Error(`Tool "${name}" in ${CONFIG_FILE} needs a "command"`);
  }
  if (raw.port !== undefined && !(Number.isInteger(raw.port) && (raw.port as number) > 0 && (raw.port as number) < 65536)) {
    throw new Error(`Tool "${name}" in ${CONFIG_FILE} has an invalid "port"`);
  }
  const env: Record<string, string> = {};
  if (raw.env && typeof raw.env === 'object') {
    for (const [k, v] of Object.entries(raw.env as Record<string, unknown>)) env[k] = String(v);
  }
  return {
    name,
    description: typeof raw.description === 'string' ? raw.description : raw.command,
    command: raw.command,
    cwd: resolve(root, typeof raw.cwd === 'string' ? raw.cwd : '.'),
    port: raw.port as number | undefined,
    env,
    source: 'devtools.json',
  };
}

/**
 * Tools for a project folder: the ones in devtools.json, plus every
 * package.json script as `npm:<script>`.
 */
export function loadTools(root: string = process.cwd()): Tool[] {
  const tools: Tool[] = [];
  const configPath = join(root, CONFIG_FILE);
  if (existsSync(configPath)) {
    const config = readJson(configPath) as { tools?: Record<string, RawTool> };
    if (!config || typeof config !== 'object' || !config.tools || typeof config.tools !== 'object') {
      throw new Error(`${CONFIG_FILE} needs a "tools" object`);
    }
    for (const [name, raw] of Object.entries(config.tools)) tools.push(parseTool(name, raw, root));
  }

  const pkgPath = join(root, 'package.json');
  if (existsSync(pkgPath)) {
    const pkg = readJson(pkgPath) as { scripts?: Record<string, unknown> };
    for (const [script, command] of Object.entries(pkg.scripts ?? {})) {
      if (typeof command !== 'string') continue;
      tools.push({
        name: `npm:${script}`,
        description: command,
        command: `npm run ${script}`,
        cwd: resolve(root),
        env: {},
        source: 'package.json',
      });
    }
  }
  return tools;
}

/** Find tools by name. Throws with the list of known names when one is missing. */
export function pickTools(tools: Tool[], names: string[]): Tool[] {
  return names.map((name) => {
    const tool = tools.find((t) => t.name === name) ?? tools.find((t) => t.name === `npm:${name}`);
    if (!tool) {
      const known = tools.map((t) => t.name).join(', ') || 'none';
      throw new Error(`Unknown tool "${name}". Known tools: ${known}`);
    }
    return tool;
  });
}
