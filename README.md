# devtools-launcher

**English** · [Español](README.es.md)

> Start the tools your project needs (API, web app, database, watchers) from one terminal. Each line of output is labeled with the tool it came from, `--watch` restarts them when you save a file, and `port` tells you what is already running. No runtime dependencies.

[![CI](https://github.com/hvilleg-dev/devtools-launcher/actions/workflows/ci.yml/badge.svg)](https://github.com/hvilleg-dev/devtools-launcher/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
![Node.js 20+](https://img.shields.io/badge/node-%3E%3D20-blue.svg)
![Dependencies: 0](https://img.shields.io/badge/dependencies-0-brightgreen.svg)

<p align="center">
  <img src="docs/assets/demo.svg" alt="devtools-launcher listing the tools of a project, running api and web side by side with labeled output, and checking their ports" width="760">
</p>

<sub>Real output: <code>list</code>, then <code>run api web</code>, and <code>port</code> run while the API was up.</sub>

## What it does

Most projects need a few things running at once: an API, a front end, a database, a test watcher. That usually means one terminal tab per tool and remembering every command. devtools-launcher keeps them in one `devtools.json`, starts them together in one terminal, and keeps their output apart.

- **One command for everything:** `devtools-launcher run api web db`.
- **Labeled output:** every line starts with `[api]`, `[web]`… in its own color.
- **Restart on save:** `--watch` stops and starts the tools when a file changes (it skips `node_modules`, `.git`, `dist`, `build`).
- **Your scripts for free:** every `package.json` script is a tool too, as `npm:<script>`.
- **Port check:** `devtools-launcher port` shows which of your tools' ports are in use and which are free.
- **Clean stop:** Ctrl+C stops every tool and its child processes, on Windows, macOS and Linux.

## Quick start

It is not on npm yet. Run it from GitHub:

```bash
npx github:hvilleg-dev/devtools-launcher init        # creates devtools.json
npx github:hvilleg-dev/devtools-launcher list
npx github:hvilleg-dev/devtools-launcher run api web --watch
```

Or install it in your project: `npm install --save-dev github:hvilleg-dev/devtools-launcher`, then use `npx devtools-launcher …`.

## devtools.json

```json
{
  "tools": {
    "api": { "command": "npm run dev", "description": "API server", "port": 3000 },
    "web": { "command": "npm start", "description": "Web app", "cwd": "web", "port": 5173 },
    "db":  { "command": "docker compose up db", "port": 5432, "env": { "POSTGRES_PASSWORD": "dev" } },
    "lint": "npx eslint . --watch"
  }
}
```

| Field | Meaning |
|---|---|
| `command` | What to run, with your system shell. A tool can also be just the command string. |
| `description` | Shown by `list`. |
| `cwd` | Folder to run in, relative to the project. |
| `port` | Port the tool uses, checked by `port`. |
| `env` | Extra environment variables. |

## Commands

| Command | What it does |
|---|---|
| `list` | Shows the tools of the current folder. |
| `run <tool> [tool…]` | Starts the tools side by side. Exits with the first non-zero exit code. |
| `run <tool> --watch` | Same, and restarts them when a file changes. Stop with Ctrl+C. |
| `port [port…]` | Checks whether something listens on each port. With no port, checks the tools' ports. |
| `init` | Creates a sample `devtools.json` (`--force` to overwrite). |

Exit codes: `0` success, `1` a tool or the config failed, `2` wrong usage.

## Use it from code

```ts
import { loadTools, pickTools, runTools, checkPort } from 'devtools-launcher';

const tools = pickTools(loadTools(process.cwd()), ['api', 'web']);
const code = await runTools(tools, { watch: false });
console.log(await checkPort(3000)); // { port: 3000, open: true, host: '127.0.0.1' }
```

## Upgrading from 1.0.0

Version 1.0.0 didn't start anything and crashed on start. In 2.0.0 the three built-in tools are gone: put your tools in `devtools.json`, or use your `package.json` scripts. `inspect` is now `port` (the old name still works).

## Development

```bash
npm install
npm test            # compile and run the tests (node:test)
npm run typecheck
npm run build       # output in dist/
```

CI runs on Linux, Windows and macOS with Node.js 20, 22 and 24. How it works inside: [docs/architecture.md](docs/architecture.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md), the [code of conduct](CODE_OF_CONDUCT.md) and the [security policy](SECURITY.md).

## License

[MIT](LICENSE) © Harold Villegas
