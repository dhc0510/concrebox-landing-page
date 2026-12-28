# Comandos

Comandos reales del proyecto. No marcar como probado si no se ejecutó en la tarea actual.

## Requisitos locales

- Node.js 20 o superior recomendado.
- npm.

## Instalación

```bash
npm install
```

Para CI se usa:

```bash
npm ci
```

## Desarrollo

```bash
npm run dev
```

## Build

```bash
npm run build
```

Genera el sitio estático en `out/` por la configuración `output: "export"`.

## Lint

```bash
npm run lint
```

## Documentación

```bash
npm run docs:sync
npm run docs:check
npm run docs:status
npm run docs:watch
```

## Seguridad

```bash
npm run security:check
npm run security:test
npm run security:headers
npm run security:audit-deps
```

- `security:check`: validación local determinista de controles estáticos.
- `security:test`: alias de `security:check`.
- `security:headers`: valida la configuración de headers en `public/.htaccess`.
- `security:audit-deps`: ejecuta `npm audit --omit=dev --audit-level=moderate`.

## SEO

Ejecutar primero:

```bash
npm run build
```

Luego:

```bash
npm run seo:check
npm run seo:links
npm run seo:assets
npm run seo:build
npm run seo:sitemap
```

- `seo:check`: validación completa de metadata, canonical, JSON-LD, robots, sitemap, links y assets.
- `seo:links`: valida anchors internos y enlaces externos seguros.
- `seo:assets`: valida imágenes referenciadas y reporta assets pesados no referenciados.
- `seo:build`: valida presencia del export y metadata crítica.
- `seo:sitemap`: valida `robots.txt` y `sitemap.xml`.

## Scripts detectados en package.json

<!-- AUTO-GENERATED:START scripts-package-json -->
Contenido administrado automáticamente. No editar dentro de los marcadores.

- `npm run build` → `next build`
- `npm run dev` → `next dev`
- `npm run docs:check` → `node scripts/docs-tools.mjs check`
- `npm run docs:hook` → `node scripts/docs-tools.mjs hook`
- `npm run docs:status` → `node scripts/docs-tools.mjs status`
- `npm run docs:sync` → `node scripts/docs-tools.mjs sync`
- `npm run docs:watch` → `node scripts/docs-tools.mjs watch`
- `npm run lint` → `eslint .`
- `npm run security:audit-deps` → `npm audit --omit=dev --audit-level=moderate`
- `npm run security:check` → `node scripts/security-check.mjs check`
- `npm run security:headers` → `node scripts/security-check.mjs headers`
- `npm run security:test` → `npm run security:check`
- `npm run seo:assets` → `node scripts/seo-tools.mjs assets`
- `npm run seo:build` → `node scripts/seo-tools.mjs build`
- `npm run seo:check` → `node scripts/seo-tools.mjs check`
- `npm run seo:links` → `node scripts/seo-tools.mjs links`
- `npm run seo:sitemap` → `node scripts/seo-tools.mjs sitemap`
- `npm run start` → `next start`
<!-- AUTO-GENERATED:END scripts-package-json -->

## Hook documental

Activar localmente, solo con autorización del usuario:

```bash
git config --local core.hooksPath .githooks
```

Desactivar:

```bash
git config --local --unset core.hooksPath
```

## Despliegue

La publicación es automática al unir en `main` (ver Despliegue en el README).

No ejecutar push sin autorización explícita del usuario.

## Verificación del catálogo

- Ejecutar `node scripts/catalog-check.mjs` para cotejar las 14 fichas y sus archivos contra la tabla transcrita del PDF en `docs/CATALOG_VERIFICATION.md`.

## Verificación del tema

- `node scripts/theme-check.mjs`: prueba tema del sistema, elección guardada, cambios, sincronización entre pestañas, valores inválidos y almacenamiento no disponible.

## Actualización de seguridad — 2026-09-10

Se verificaron build, lint, security:audit-deps (0 vulnerabilidades), security:check, seo:check, docs:check y los scripts de catálogo y tema después de actualizar las dependencias.

## Recuperación FTP — 2026-09-10

La ejecución 34551706055 pasó todos los controles y falló al reemplazar `404/index.html` (FTP 550: ruta inexistente). Se usa `.ftp-deploy-sync-state-v2.json` para reconstruir el seguimiento remoto y crear de nuevo los directorios del export. Se mantiene este nombre en despliegues posteriores; no se activa borrado total. Los archivos históricos fuera del nuevo inventario permanecen en el servidor.

## Catálogo combinado

`node scripts/catalog-check.mjs` verifica las 23 fichas, los datos corregidos de Singapur/Tokio, los assets y el orden ascendente inicial y al limpiar filtros.


## Asistente con IA — 2026-12-26

Desde `asistente/`, con `npm ci` hecho ahí y en la raíz:

- `npm run probar`: compila y abre la página con el chat en `http://localhost:3190`. No publica.
- `npm test`: pruebas sin gastar cupo. `npm run evaluar`: preguntas reales, gasta cupo.
- `npm run publicar`: publica el servicio en Cloudflare y conecta la página en esta carpeta. Repetir al cambiar el catálogo, la marca o la información extra. Después se despliega la página.


## Ver la versión compilada — 2026-12-27

`npm run build` y luego `node scripts/preview.mjs 4320`. Abre solo en esta computadora, en el puerto 4320. Para verla en un celular del mismo wifi se agrega la IP de la computadora: `node scripts/preview.mjs 4320 <IP>`.
