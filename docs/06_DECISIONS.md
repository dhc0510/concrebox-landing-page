# Decisiones

## 2026-07-22 — Exportación estática para Hostinger

- Estado: aceptada.
- Decisión: usar `output: "export"` en Next.js y desplegar la carpeta `out/` a Hostinger.
- Contexto: el plan Hostinger Single sirve correctamente archivos estáticos y no está pensado para ejecutar `next start` como servidor Node.
- Motivo: la landing no requiere backend, base de datos ni SSR dinámico.
- Consecuencias: imágenes con `next/image` se configuran como `unoptimized`; el despliegue se realiza por FTP desde GitHub Actions.

## 2026-07-22 — Dominio canónico de producción

- Estado: aceptada.
- Decisión: usar `https://concreboxpty.com/` como URL canónica.
- Contexto: el dominio fue comprado y configurado en Hostinger.
- Motivo: evitar previews, SEO y documentación apuntando al dominio temporal de Vercel.
- Consecuencias: metadata, sitemap, robots y README deben mantenerse con el dominio real.

## 2026-07-22 — Documentación continua con sincronización determinista

- Estado: aceptada.
- Decisión: usar documentos Markdown en `docs/`, reglas en `AGENTS.md` y scripts Node sin dependencias nuevas.
- Contexto: el proyecto ya usa Node/npm por Next.js.
- Motivo: mantener documentación concisa, verificable y útil para Codex/Obsidian sin introducir herramientas externas.
- Consecuencias: cambios materiales deben acompañarse de `npm run docs:sync` y `npm run docs:check`.

## 2026-07-22 — Seguridad esencial para landing estática

- Estado: aceptada.
- Decisión: implementar controles aplicables al sitio estático mediante `.htaccess`, scripts Node sin dependencias nuevas y validaciones en GitHub Actions.
- Contexto: el proyecto no tiene backend, base de datos, autenticación, API ni formularios procesados por servidor.
- Motivo: reducir riesgos reales del frontend/hosting sin inventar una arquitectura inexistente.
- Consecuencias: SQL Injection, CSRF, CORS, auth, sesiones, SSRF y rate limit propio quedan documentados como no aplicables; headers, secretos, dependencias, XSS/DOM y enlaces externos se validan localmente.

## 2026-07-22 — SEO técnico verificable para sitio estático

- Estado: aceptada.
- Decisión: validar SEO mediante scripts Node locales sin dependencias nuevas y ejecutar `npm run seo:check` en CI después del build.
- Contexto: el sitio se exporta como HTML estático para Hostinger y necesita previews sociales, canonical y crawl básicos confiables.
- Motivo: evitar regresiones en metadata, JSON-LD, sitemap, robots, enlaces y assets sin depender de revisión manual.
- Consecuencias: el SEO se verifica sobre `out/`; se debe ejecutar `npm run build` antes de los comandos `seo:*`.

## 2026-07-22 — Optimización de imágenes principales

- Estado: aceptada.
- Decisión: crear variantes JPG `*-optimized.jpg` para imágenes principales de hero, sistema, modelos y galería.
- Contexto: las imágenes PNG principales pesaban entre 2.2 MB y 2.9 MB cada una.
- Motivo: reducir peso de carga manteniendo la calidad visual premium de la landing.
- Consecuencias: los PNG originales permanecen en `public/images/` como referencia histórica, pero la landing usa las variantes optimizadas.

## 2026-09-10 — Catálogo verificado y carga de imágenes por vista

- Sustituir los catálogos anteriores por las 14 fichas del PDF aportado, sin selector de año.
- Extraer originales; usar WebP, planos completos sin pérdida y variantes ligeras. Montar solo la imagen activa para evitar descargas ocultas.
- Mantener trazabilidad de páginas, valores y criterios en [CATALOG_VERIFICATION.md](CATALOG_VERIFICATION.md).

## 2026-09-10 — Tema sin dependencias adicionales

- Usar tokens CSS de superficies y texto, conservando colores fijos sobre fotografías y CTAs.
- Aplicar el tema mediante un pequeño script local síncrono antes del pintado para evitar destellos; persistir únicamente la preferencia visual.
- Usar `useSyncExternalStore` para mantener el botón y la hidratación coherentes.

## 2026-09-10 — Corregir auditoría de CI

Actualizar dependencias vulnerables y conservar `security:audit-deps` como requisito de despliegue. El fallo remoto estaba en la auditoría, antes del build y FTP.

## Recuperación FTP — 2026-09-10

La ejecución 34551706055 pasó todos los controles y falló al reemplazar `404/index.html` (FTP 550: ruta inexistente). Se usa `.ftp-deploy-sync-state-v2.json` para reconstruir el seguimiento remoto y crear de nuevo los directorios del export. Se mantiene este nombre en despliegues posteriores; no se activa borrado total. Los archivos históricos fuera del nuevo inventario permanecen en el servidor.

## 2026-09-11 — Catálogo combinado por precio

Sumar las 9 casas del PDF 2025 a las 14 del PDF 2026, sin filtro de año. Precio ascendente como selección inicial y al limpiar filtros. Los datos confirmados por el usuario para Singapur y Tokio prevalecen sobre los planos, conservados sin alteración. Se mantienen las áreas con las etiquetas de cada fuente.


## Asistente con IA — 2026-12-26

Servicio aparte en Cloudflare porque la página no tiene servidor y la clave no puede llegar al navegador. Respuestas revisadas por código además de las instrucciones, porque la IA puede equivocarse. Un tercer modelo de IA se probó y se descartó por incluir una casa fuera del presupuesto.


## Terreno por medidas, sin casa 3D — 2026-12-27

El catálogo cambia, así que lo interactivo usa datos de cada ficha: agregar un modelo pide el largo y el ancho de su plano. El usuario descartó la casa ilustrativa en 3D porque cargó mal en su iPhone, mostraba una sola casa y no dejaba apreciar los modelos. Tampoco se hacen maquetas por modelo.


## Inicio en escena y accesos principales — 2026-12-27

El usuario pidió un inicio sorprendente que avance al deslizar y no moleste. Se usan las fotos reales de la marca en vez de un modelo 3D, y el efecto no depende de ninguna casa del catálogo. Los modelos con filtros, el terreno y el chat son lo más usado: van primero y siempre a un toque. Los accesos saltan directo, sin desplazamiento suave, para no obligar a pasar por la escena. Los botones flotantes ya no se asoman en el borde porque se percibía como un error.


## Sin escena al deslizar y orden original — 2026-12-27

Reemplaza la entrada anterior sobre el inicio en escena y el orden. El usuario vio la entrada a la casa al deslizar y no le gustó: quiere una interacción creativa, o un desplazamiento sencillo. También pidió volver al orden original, porque la barra de abajo y los botones del inicio ya dan acceso rápido a los modelos y al terreno. Se preparan dos inicios para comparar; al elegir se borra el otro y las páginas temporales.

## Varias casas, inicio más corto y letra de los botones — 2026-12-27

El usuario pidió poner más de una casa en el terreno, pensando en condominios. Las casas no se enciman: cada una toma el lugar libre más cercano, y las que dejan de caber al reducir el terreno vuelven al ampliarlo. El terreno llega a 100 m por lado.

También pidió aligerar el inicio en celular: se muestra un título corto, sin la línea superior, con un botón principal y dos accesos discretos. En escritorio sigue el texto completo. Los botones conservan su forma redonda, pero su letra pasa de 7–11 px en mayúsculas a 13–16 px normal. El menú superior ya no deja ver el texto que pasa por debajo.

## Inicio elegido: del día a la noche — 2026-12-27

El usuario comparó los dos inicios en su teléfono, eligió el del día a la noche y aprobó la página. Se borró el inicio por módulos y las páginas temporales; siguen en el historial de Git (`1a60b16`). La carpeta de trabajo vuelve a ser una sola, `Projectos/concrebox-web`. Publicar queda aparte.

## Publicación automática desde main — 2026-12-28

El usuario pidió que unir un cambio en `main` lo publique sin una segunda subida. Reemplaza el envío por FTP a Hostinger, que ya no servía la página. El servidor busca lo aprobado en vez de recibir conexiones de GitHub, para no guardar llaves del servidor en GitHub.
