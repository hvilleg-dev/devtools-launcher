# Contributing to devtools-launcher

**English** · [Español](CONTRIBUTING.es.md)

Thanks for helping. Small, focused pull requests are easiest to review.

## Setup

```bash
git clone https://github.com/hvilleg-dev/devtools-launcher.git
cd devtools-launcher
npm install
npm test
node dist/cli.js list
```

You need Node.js 20 or newer.

## Making changes

1. Create a branch: `git checkout -b feat/new-command`.
2. Add tests in `tests/` (they use Node's built-in `node:test`).
3. Run `npm run typecheck` and `npm test`.
4. If you change how tools are started or stopped, update [docs/architecture.md](docs/architecture.md).
5. Use [Conventional Commits](https://www.conventionalcommits.org/): `feat(run): add --only-failed`.
6. Open a pull request against `master`. CI runs on Linux, Windows and macOS with Node.js 20, 22 and 24.

Please keep the project free of runtime dependencies.
