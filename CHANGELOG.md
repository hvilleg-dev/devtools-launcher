# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.0] - 2026-12-31

### Fixed

- `run` now starts the tools. In 1.0.0 it only printed "Started", and the CLI crashed on start because `chalk` 5 can't be loaded from CommonJS.
- CI now runs on the `master` branch (it listened on `main`, so it never ran), with a lockfile, on Linux, Windows and macOS with Node.js 20, 22 and 24.

### Changed

- Tools come from `devtools.json` in your project and from your `package.json` scripts (`npm:<script>`). The three built-in tools (vscode, devserver, debug) were removed.
- `run` accepts several tools at once and labels each line of output. `--watch` restarts them when a file changes.
- `inspect <port>` is now `port <port>` (the old name still works). It checks whether something listens on the port, instead of printing a fixed message.
- No runtime dependencies (`chalk`, `commander` and `dotenv` removed). Tests use `node:test`. Requires Node.js 20 or newer.

### Added

- `init` creates a sample `devtools.json`.
- README in English and Spanish, security policy, code of conduct.

## [1.0.0] - 2026-11-03

### Added

- Initial release with core CLI functionality
- `list` command to discover available tools
- `run` command with hot-reload support
- `inspect` command for socket monitoring
- Full TypeScript implementation with Jest tests
- GitHub Actions CI/CD pipeline
- MIT License

### Features

- Tool registry system
- File watching integration
- Port inspection capabilities
- Commander.js-based CLI
- >80% test coverage

[1.0.0]: https://github.com/hvilleg-dev/devtools-launcher/releases/tag/v1.0.0
