# Contribuir a devtools-launcher

[English](CONTRIBUTING.md) · **Español**

Gracias por ayudar. Los pull requests pequeños y enfocados son los más fáciles de revisar.

## Preparación

```bash
git clone https://github.com/hvilleg-dev/devtools-launcher.git
cd devtools-launcher
npm install
npm test
node dist/cli.js list
```

Necesitas Node.js 20 o superior.

## Cómo hacer cambios

1. Crea una rama: `git checkout -b feat/nuevo-comando`.
2. Agrega pruebas en `tests/` (usan `node:test`, incluido en Node).
3. Ejecuta `npm run typecheck` y `npm test`.
4. Si cambias cómo se inician o detienen las herramientas, actualiza [docs/architecture.md](docs/architecture.md).
5. Usa [Conventional Commits](https://www.conventionalcommits.org/es/): `feat(run): agregar --only-failed`.
6. Abre el pull request contra `master`. CI corre en Linux, Windows y macOS con Node.js 20, 22 y 24.

Por favor, mantén el proyecto sin dependencias de ejecución.
