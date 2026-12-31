# Security

**English** · [Español](SECURITY.es.md)

Please report security problems privately through [GitHub security advisories](https://github.com/hvilleg-dev/devtools-launcher/security/advisories/new), not in public issues. Include the command you ran, your operating system and your Node.js version.

devtools-launcher runs the commands written in your project's `devtools.json` and `package.json` with your system shell, with your permissions. Only run it in projects you trust, as you would with `npm run`. It makes no network calls except the local port check, and has no runtime dependencies.
