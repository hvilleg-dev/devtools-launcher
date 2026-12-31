# Architecture

[README](../README.md)

devtools-launcher is four small modules with no runtime dependencies.

```mermaid
graph LR
    A[cli.ts] --> B[config.ts]
    A --> C[runner.ts]
    A --> D[ports.ts]
    B -->|devtools.json + package.json scripts| A
    C -->|child processes, labeled output, fs.watch| A
    D -->|TCP connect to 127.0.0.1 and ::1| A
```

- **`config.ts`** reads `devtools.json` (`tools` object: `command`, optional `description`, `cwd`, `port`, `env`) and adds every `package.json` script as `npm:<script>`.
- **`runner.ts`** starts each tool with the system shell, prefixes every output line with the tool's name, and returns the first non-zero exit code. With `--watch` it uses `fs.watch` (recursive, ignoring `node_modules`, `.git`, `dist`, `build`, `coverage`, `.next`), waits 300 ms for changes to settle, stops every tool and starts them again. Processes are stopped as a tree: a process group on macOS and Linux, `taskkill /T` on Windows.
- **`ports.ts`** tries a TCP connection to `127.0.0.1` and `::1`. If one answers within 500 ms, the port is in use.
- **`cli.ts`** parses the arguments and maps exit codes: `0` success, `1` a tool or the config failed, `2` wrong usage.

## Trade-offs

- **Shell commands** keep `devtools.json` simple (`"npm run dev"`), at the cost of shell differences between Windows and macOS/Linux.
- **No process manager:** tools stop when you press Ctrl+C. There is no daemon, no log files and no restart on crash.
- **Port check, not socket inspection:** it tells you whether something listens on a port, not which process it is.
