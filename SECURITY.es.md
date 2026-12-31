# Seguridad

[English](SECURITY.md) · **Español**

Reporta los problemas de seguridad en privado con los [avisos de seguridad de GitHub](https://github.com/hvilleg-dev/devtools-launcher/security/advisories/new), no en issues públicos. Incluye el comando que usaste, tu sistema operativo y tu versión de Node.js.

devtools-launcher ejecuta los comandos escritos en el `devtools.json` y el `package.json` de tu proyecto con la terminal de tu sistema y con tus permisos. Úsalo solo en proyectos de confianza, igual que con `npm run`. No hace llamadas de red, salvo la revisión local de puertos, y no tiene dependencias de ejecución.
