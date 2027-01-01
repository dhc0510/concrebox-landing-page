# SEO, contenido y rendimiento

Estado vigente del SEO técnico de CONCREBOX PTY.

## Veredicto actual

El sitio cuenta con una base SEO sólida para una landing estática: URL canónica de producción, metadata social, `robots.txt`, `sitemap.xml`, JSON-LD, H1 único, enlaces verificables y assets principales optimizados.

No se promete ranking. La optimización implementada reduce fricción técnica para indexación, previews sociales y rendimiento percibido.

## Dominio canónico

- Producción: `https://concreboxpty.com/`
- Sitemap: `https://concreboxpty.com/sitemap.xml`
- Idioma: español para Panamá (`es` en HTML, `es-PA` en datos estructurados).

## Inventario SEO

| Área | Estado | Implementación |
| --- | --- | --- |
| Title y description | Cubierto | `app/layout.tsx` |
| Canonical | Cubierto | `https://concreboxpty.com/` |
| Open Graph | Cubierto | Título, descripción, URL, site name, tipo website e imagen absoluta |
| Twitter Card | Cubierto | `summary_large_image` |
| Meta keywords | Removido | No se usa porque es obsoleto |
| Robots | Cubierto | `public/robots.txt` |
| Sitemap | Cubierto | `public/sitemap.xml` |
| Ícono | Cubierto | Logo en `public/favicon.ico`, `favicon.svg`, `icon-192.png` (Google) y `apple-touch-icon.png` (iPhone) |
| JSON-LD | Cubierto | `WebSite`, `HomeAndConstructionBusiness`, `FAQPage` |
| H1 | Cubierto | Un H1 principal en el hero |
| Enlaces internos | Cubierto | Checks validan que los anchors existan |
| Enlaces externos | Cubierto | Checks validan apertura segura |
| Imágenes críticas | Mejorado | JPG optimizados para hero, sistema, modelos y galería |
| Lighthouse | Medido el 2027-01-01 | Ver «Accesibilidad y velocidad». No se agregó como dependencia |

## Accesibilidad y velocidad — 2027-01-01

Copia local compilada, con Lighthouse: accesibilidad, prácticas recomendadas y SEO en 100, en celular y computadora. Con la conexión lenta de la prueba, la foto principal pasó de unos 4.1 a 5.4 s a unos 2.1 s. También se revisaron con axe los modos día y noche, el menú, la ficha y el chat: sin fallas.

Para conservarla:

- El dorado `--gold` no se usa en texto sobre fondo claro: ahí va `--accent-text`.
- Todo lo que se toca mide al menos 24 × 24 px, aunque el dibujo sea menor (puntos de las tarjetas).
- Un `aria-label` contiene el texto visible del botón. El `alt` no repite el título que ya se lee al lado.
- En el inicio solo la primera foto se descarga al abrir; la tarde y la noche llegan después.
- Los estilos viajan dentro del HTML (`inlineCss` en `next.config.ts`). Dentro de `image-set()` no se resuelven las rutas: usar `url()` simple.

«Métricas web principales» de PageSpeed sale de visitas reales de los últimos 28 días: tarda hasta ese plazo en reflejar un cambio.

## Assets optimizados

Los JPG de esta tabla se volvieron a comprimir el 2027-01-01 (entre 127 y 231 KB), igual que `brand-editorial-01` a `05` y `terrain-wide.jpg`. La columna «Después» es la medida de la primera vez.

Se crearon versiones JPG optimizadas para las imágenes principales de la landing:

| Imagen | Antes | Después | Reducción aproximada |
| --- | ---: | ---: | ---: |
| `hero.png` → `hero-optimized.jpg` | 2242.8 KB | 253.3 KB | 88.7% |
| `system.png` → `system-optimized.jpg` | 2627.7 KB | 300.6 KB | 88.6% |
| `compact.png` → `compact-optimized.jpg` | 2501.3 KB | 286.5 KB | 88.5% |
| `family.png` → `family-optimized.jpg` | 2663.0 KB | 344.1 KB | 87.1% |
| `premium.png` → `premium-optimized.jpg` | 2560.4 KB | 313.1 KB | 87.8% |
| `investment.png` → `investment-optimized.jpg` | 2429.8 KB | 274.7 KB | 88.7% |
| `interior.png` → `interior-optimized.jpg` | 2860.3 KB | 293.0 KB | 89.8% |
| `installation.png` → `installation-optimized.jpg` | 2495.8 KB | 262.7 KB | 89.5% |

Los PNG originales se mantienen en `public/images/` por seguridad histórica, pero ya no se referencian desde la landing principal. Hay assets pesados no referenciados que podrían limpiarse en una tarea futura si el usuario confirma que no se necesitan.

## Comandos SEO

Ejecutar primero:

```bash
npm run build
```

Después:

```bash
npm run seo:check
npm run seo:links
npm run seo:assets
npm run seo:build
npm run seo:sitemap
```

- `seo:check`: revisión completa del export estático.
- `seo:links`: anchors internos y enlaces externos seguros.
- `seo:assets`: imágenes referenciadas y presupuestos básicos de peso.
- `seo:build`: presencia de salida estática y metadata crítica.
- `seo:sitemap`: `robots.txt` y `sitemap.xml`.

## CI

El workflow `.github/workflows/publicar.yml` ejecuta `npm run seo:check` después de `npm run build` y antes de aprobar la versión. El servidor compara además la versión nueva con la que está en línea y frena la que pierda páginas, direcciones del sitemap o la canónica.

## Medición de build

Última medición local:

- JavaScript en `out/_next`: 810.4 KB.
- CSS en `out/_next`: 63.6 KB.
- Fuentes WOFF/WOFF2 en `out/_next`: 611.3 KB.
- Imágenes referenciadas detectadas por `seo:assets`: 49.
- Peso aproximado de imágenes referenciadas: 30.25 MB, principalmente por planos del catálogo.

## Riesgos y próximos pasos

- WhatsApp, Facebook y otras plataformas pueden cachear previews antiguos aunque la metadata ya esté correcta.
- El catálogo usa variantes WebP ligeras y planos completos sin pérdida bajo demanda; los assets históricos sin uso todavía aumentan el tamaño del deploy.
- Pendiente recomendado: validar producción con PageSpeed Insights, Rich Results Test y Facebook Sharing Debugger después del próximo deploy.
- Pendiente opcional: limpiar assets grandes no referenciados si el usuario confirma que no se necesitan.

## Catálogo actualizado (2026-09-10)

- Las 14 fachadas iniciales suman 1.88 MiB; carga diferida y una sola imagen montada por tarjeta.
- Las 34 vistas completas suman 11.89 MiB y solo se solicitan individualmente al abrir la galería. Los 14 planos conservan exactamente los píxeles originales con WebP sin pérdida.
- Las vistas de tarjeta miden hasta 960 px; las miniaturas hasta 240 px. Las imágenes completas conservan su resolución original.
- Se mantiene el diseño responsive y se ajusta la proporción de las fotos a 16:10; la galería permite distribuir las miniaturas en varias filas.
- La medición anterior de 30.25 MB corresponde al catálogo previo y no describe la carga inicial vigente. Los archivos históricos siguen almacenados pero no se referencian desde el catálogo.

## Ampliación 2025 — 2026-09-11

Se suman 9 fachadas y 9 planos con 54 variantes WebP. Se mantiene la carga diferida de una sola imagen por tarjeta y los completos bajo demanda. SEO valida 171 referencias de imágenes (35.46 MB de assets referenciados, no de descarga inicial) y 63 enlaces en el export.


## Asistente con IA — 2026-12-26

Imagen para compartir nueva de 1200 × 630 con la casa, el personaje y textos corregidos. Usa otro nombre de archivo para que WhatsApp y Facebook no muestren la anterior guardada. Se añaden tipo y texto alternativo a Open Graph y Twitter.
