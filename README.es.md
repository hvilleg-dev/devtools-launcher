# devtools-launcher

[English](README.md) · **Español**

> Inicia las herramientas que tu proyecto necesita (API, web, base de datos, observadores) desde una sola terminal. Cada línea de salida lleva el nombre de la herramienta que la produjo, `--watch` las reinicia cuando guardas un archivo y `port` te dice qué ya está corriendo. Sin dependencias de ejecución.

[![CI](https://github.com/hvilleg-dev/devtools-launcher/actions/workflows/ci.yml/badge.svg)](https://github.com/hvilleg-dev/devtools-launcher/actions/workflows/ci.yml)
[![Licencia: MIT](https://img.shields.io/badge/Licencia-MIT-blue.svg)](LICENSE)
![Node.js 20+](https://img.shields.io/badge/node-%3E%3D20-blue.svg)
![Dependencias: 0](https://img.shields.io/badge/dependencias-0-brightgreen.svg)

<p align="center">
  <img src="docs/assets/demo.svg" alt="devtools-launcher mostrando las herramientas de un proyecto, ejecutando api y web a la vez con salida etiquetada, y revisando sus puertos" width="760">
</p>

<sub>Salida real: <code>list</code>, luego <code>run api web</code>, y <code>port</code> ejecutado mientras la API estaba arriba.</sub>

## Qué hace

La mayoría de proyectos necesitan varias cosas corriendo a la vez: una API, la web, una base de datos, las pruebas en modo observador. Eso suele significar una pestaña por herramienta y recordar cada comando. devtools-launcher los guarda en un `devtools.json`, los inicia juntos en una terminal y mantiene separada la salida de cada uno.

- **Un comando para todo:** `devtools-launcher run api web db`.
- **Salida etiquetada:** cada línea empieza con `[api]`, `[web]`… en su propio color.
- **Reinicio al guardar:** `--watch` detiene e inicia las herramientas cuando cambia un archivo (ignora `node_modules`, `.git`, `dist`, `build`).
- **Tus scripts incluidos:** cada script de `package.json` también es una herramienta, como `npm:<script>`.
- **Revisión de puertos:** `devtools-launcher port` muestra qué puertos de tus herramientas están ocupados y cuáles libres.
- **Detención limpia:** Ctrl+C detiene cada herramienta y sus procesos hijos, en Windows, macOS y Linux.

## Inicio rápido

Todavía no está en npm. Úsalo desde GitHub:

```bash
npx github:hvilleg-dev/devtools-launcher init        # crea devtools.json
npx github:hvilleg-dev/devtools-launcher list
npx github:hvilleg-dev/devtools-launcher run api web --watch
```

O instálalo en tu proyecto: `npm install --save-dev github:hvilleg-dev/devtools-launcher`, y luego usa `npx devtools-launcher …`.

## devtools.json

```json
{
  "tools": {
    "api": { "command": "npm run dev", "description": "Servidor de la API", "port": 3000 },
    "web": { "command": "npm start", "description": "Aplicación web", "cwd": "web", "port": 5173 },
    "db":  { "command": "docker compose up db", "port": 5432, "env": { "POSTGRES_PASSWORD": "dev" } },
    "lint": "npx eslint . --watch"
  }
}
```

| Campo | Significado |
|---|---|
| `command` | Qué ejecutar, con la terminal de tu sistema. Una herramienta también puede ser solo el texto del comando. |
| `description` | Lo que muestra `list`. |
| `cwd` | Carpeta donde se ejecuta, relativa al proyecto. |
| `port` | Puerto que usa la herramienta, revisado por `port`. |
| `env` | Variables de entorno adicionales. |

## Comandos

| Comando | Qué hace |
|---|---|
| `list` | Muestra las herramientas de la carpeta actual. |
| `run <herramienta> [herramienta…]` | Inicia las herramientas a la vez. Termina con el primer código de salida distinto de cero. |
| `run <herramienta> --watch` | Igual, y las reinicia cuando cambia un archivo. Detén con Ctrl+C. |
| `port [puerto…]` | Revisa si algo escucha en cada puerto. Sin puertos, revisa los de las herramientas. |
| `init` | Crea un `devtools.json` de ejemplo (`--force` para reemplazarlo). |

Códigos de salida: `0` todo bien, `1` falló una herramienta o la configuración, `2` uso incorrecto.

## Desde código

```ts
import { loadTools, pickTools, runTools, checkPort } from 'devtools-launcher';

const tools = pickTools(loadTools(process.cwd()), ['api', 'web']);
const code = await runTools(tools, { watch: false });
console.log(await checkPort(3000)); // { port: 3000, open: true, host: '127.0.0.1' }
```

## Si usabas la 1.0.0

La versión 1.0.0 no iniciaba nada y fallaba al arrancar. En la 2.0.0 ya no están las tres herramientas incluidas: pon tus herramientas en `devtools.json` o usa los scripts de tu `package.json`. `inspect` ahora es `port` (el nombre antiguo sigue funcionando).

## Desarrollo

```bash
npm install
npm test            # compila y corre las pruebas (node:test)
npm run typecheck
npm run build       # salida en dist/
```

CI corre en Linux, Windows y macOS con Node.js 20, 22 y 24. Cómo funciona por dentro: [docs/architecture.md](docs/architecture.md).

## Contribuir

Mira [CONTRIBUTING.es.md](CONTRIBUTING.es.md), el [código de conducta](CODE_OF_CONDUCT.es.md) y la [política de seguridad](SECURITY.es.md).

## Licencia

[MIT](LICENSE) © Harold Villegas
