# Mapa de módulos

Este mapa ayuda a localizar código sin escanear todo el repositorio.

## Rutas de alto nivel detectadas

<!-- AUTO-GENERATED:START rutas-alto-nivel -->
Contenido administrado automáticamente. No editar dentro de los marcadores.

- `.githooks/` — ruta detectada
- `.github/` — ruta detectada
- `app/` — ruta detectada
- `components/` — ruta detectada
- `data/` — ruta detectada
- `docs/` — ruta detectada
- `public/` — ruta detectada
- `scripts/` — ruta detectada
<!-- AUTO-GENERATED:END rutas-alto-nivel -->

## Mapa funcional

| Área | Ruta relativa | Responsabilidad | Entradas principales | Consumidores |
| --- | --- | --- | --- | --- |
| App shell | `app/layout.tsx` | Metadata, fuentes, estilos y schema | Metadata del negocio | Todo el sitio |
| Página principal | `app/page.tsx` | Render de la landing | `LandingPage` | Next.js |
| Landing | `components/LandingPage.tsx` | Secciones principales y CTAs | Imágenes públicas, copy del negocio | `app/page.tsx` |
| Catálogo | `components/CatalogSection.tsx` | Catálogo unificado, filtros sin año, resultados y modal | `catalogCollection` | Landing |
| Card de modelo | `components/ModelCard.tsx` | Presentación de cada modelo | `CatalogModel` | Catálogo |
| Filtros | `components/ModelFilters.tsx` | UI de filtros | Estado de filtro | Catálogo |
| Modal | `components/ModelGalleryModal.tsx` | Visualización ampliada | Modelo seleccionado | Catálogo |
| Datos | `data/catalog.ts` | Modelos, áreas, imágenes y features | Edición manual | Catálogo |
| Estilos catálogo | `app/catalog.css` | Diseño responsive del catálogo | Clases del catálogo | Componentes de catálogo |
| Estilos globales | `app/globals.css` | Diseño general de la landing | Clases globales | Todo el sitio |
| Automatización docs | `scripts/docs-tools.mjs` | Sync/check/status/watch documental | Git, docs, package.json | npm scripts, hook |
| Seguridad estática | `scripts/security-check.mjs` | Validación de headers, secretos, enlaces y sinks DOM | Código fuente, `.htaccess`, workflow | npm scripts, hook, CI |
| SEO técnico | `scripts/seo-tools.mjs` | Validación de metadata, canonical, JSON-LD, links, robots, sitemap y assets | Export `out/`, código fuente, `public/` | npm scripts, CI |
| Hook docs | `.githooks/pre-commit` | Validación antes del commit | npm docs hook | Git local si se activa |
| Headers Hostinger | `public/.htaccess` | HTTPS, headers de navegador y listado de directorios | Apache/Hostinger | Producción estática |
| Deploy | `.github/workflows/publicar.yml` | Pruebas, aprobación y comprobación de la página real | Servidor propio | GitHub Actions |

## Notas

- Evitar listar cada imagen individual salvo que la tarea sea de assets.
- Para cambios de catálogo, empezar por `data/catalog.ts`, `CatalogSection.tsx`, `ModelCard.tsx` y `ModelGalleryModal.tsx`.

- `scripts/catalog-check.mjs`: cotejo de datos y archivos de las 23 fichas contra la transcripción documental del PDF.
- `docs/CATALOG_VERIFICATION.md`: fuente, páginas, precios, áreas y criterios de verificación del catálogo.

## Tema visual

- `components/ThemeToggle.tsx`: botón accesible y suscripción al tema.
- `public/theme-init.js`: inicialización previa al pintado, persistencia y sincronización.
- `app/theme.css`: tokens, superficies y controles de ambos modos.
- `scripts/theme-check.mjs`: regresiones de preferencias y almacenamiento.

## Navbar transparente — 2026-09-11

Se recuperan los estilos originales del navbar en globals.css: transparente al inicio, línea inferior tenue y fondo oscuro translúcido con desenfoque al superar 36 px de scroll. Se conservan el selector día/noche, su espacio responsive y los demás cambios. El botón del tema usa un acabado transparente con texto blanco dentro del navbar.


## Upala — 2026-10-01

Actualizada únicamente la ficha de Upala y sus cuatro vistas en `data/catalog.ts`, con assets versionados `public/images/catalog/verified/upala-20261001-*`. Conserva precio y áreas; especifica cocina y terraza posterior. Origen, tratamiento y limitaciones documentados en `CATALOG_VERIFICATION.md`. Los otros 22 modelos y el diseño no cambian.


## Asistente con IA — 2026-12-26

- `asistente/`: servicio, información y pruebas. Tiene su propio `package.json`.
- `components/ChatAssistant.tsx`, `ChatPanel.tsx`, `ChatFigure.tsx` y `app/chat.css`: botón, conversación y personaje. El panel se descarga al abrirlo.
- `data/asistente.ts`: dirección del servicio y evento que abre la galería de un modelo.


## Experiencia interactiva — 2026-12-27

- `components/LotPlanner.tsx` y `data/terreno.ts`: terreno a escala, lugar libre para cada casa (`place`), acomodo en filas (`inRows`) y evento para probar un modelo.
- `components/HeroCopy.tsx`: título, accesos y datos del inicio. `components/HeroDayNight.tsx`: inicio del día a la noche.
- `assets/inicio/`: fotos del inicio y de la vitrina. `hora-*` salen de `terrain-wide.jpg` (mediodía, tarde y noche), en AVIF y WebP: `ancha` es la foto completa y `alta`, el recorte central para teléfono vertical. `interior-noche.webp` sale de `interior-optimized.jpg`. Se importan desde el código para que lleven nombre único y se guarden un año en el navegador.
- `components/FirstPaint.tsx` y `public/theme-init.js`: al abrir, el navegador pinta primero lo visible; las demás secciones se preparan después de cargar.
- `components/useNear.ts`: avisa cuando una sección está por verse, para descargar sus fotos hasta entonces.
- `components/motionFeatures.ts`: parte de `framer-motion` que se descarga después de cargar. En los componentes se usa `m.` y no `motion.`.
- `data/contacto.ts`: enlace general de WhatsApp.
- `components/ModelShowcase.tsx`: vitrina de casas.
- `components/QuickBar.tsx`: barra fija de teléfono y tableta.
- `components/FloatingGuard.tsx`: reduce los botones flotantes en escritorio.
- `app/experience.css`: estilos de estas piezas.
- `scripts/preview.mjs`: sirve `out/` en esta computadora.
