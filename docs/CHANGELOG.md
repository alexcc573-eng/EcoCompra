## 2026-12-21 — Mejora de cobertura de búsqueda comercial

- Se aumentó el límite de resultados de los catálogos directos a 24 por consulta y hasta 48 fichas deduplicadas por tienda al usar variantes.
- Se añadieron variantes concisas y sinónimos para ampliar consultas con pocos resultados.
- Se conservaron fichas sin precio publicado, mostrándolas sin cotización.
- Se mejoró el ranking para aceptar coincidencias parciales de marca y características, sin relajar la coincidencia de números/modelos ni la exclusión de accesorios.
- Se agregan DuckDuckGo, Bing y Brave opcional en un solo panel de descubrimiento web, con hasta 24 resultados y fuente identificada.
- Se aumentó la visualización inicial a 18 resultados y la carga progresiva en bloques de 18.
- Validación: 47 pruebas aprobadas y smoke test de preview aprobado (121 fichas de catálogos y 20 resultados web para «audifonos»).

- Smoke test de preview aprobado: 48 fichas brutas de los seis catálogos y 10 resultados DuckDuckGo para «audifonos».
- Corrección crítica: los proxies de Cloudflare ahora siguen redirecciones públicas; se eliminó el `TypeError` que impedía consultar las tiendas desde Pages Functions.
## 2026-12-21 — Búsqueda web alineada al APK 0.23.0

- Se añadió descubrimiento de productos con DuckDuckGo HTML, DuckDuckGo Lite y respaldo Bing.
- Se eliminó la dependencia obligatoria de una clave Brave para obtener resultados web generales.
- Brave Search se mantiene como proveedor opcional.
- Se muestran resultados web con título, dominio, descripción y enlace; no se inventan precios ni disponibilidad.
- Se actualizó el estado de servicios, la interfaz de resultados y las pruebas automatizadas.

# Changelog

## 2026-12-20 — EcoVision: reconocimiento mediante fotografía

- Se incorporó el endpoint server-side `POST /api/recognize-product` con Cloudflare Pages Functions.
- Se conectó la Responses API con `gpt-6-luna` para analizar imágenes y devolver marca, modelo, categoría, texto visible y una búsqueda sugerida.
- Se integró el reconocimiento visual en la pantalla Escanear y en el acceso rápido de fotografía.
- Se añadió compresión de imagen en el navegador, vista previa, resultado editable y acción para buscar coincidencias.
- Se mantuvo la lectura local de códigos de barras como pista complementaria y como alternativa de búsqueda.
- Se añadió la migración D1 `0001_ai_usage.sql` para registrar tokens, coste estimado y estado de solicitudes sin guardar fotografías ni IP en texto plano.
- Se añadieron límites de solicitudes, validación de entradas y manejo controlado de errores.
- Se incorporaron pruebas automatizadas para el endpoint y su integración en GitHub Actions.
- Se actualizó la versión a 0.18.0 y se renovó la caché del service worker.
- La activación de producción sigue pendiente de verificar el binding D1, el secreto de OpenAI y el despliegue de Cloudflare Pages.

## 2026-12-20 — Fase 0 y Fase 1 inicial

- Se creó la rama `feature/ecoai-prototype` desde `main`.
- Se auditó la estructura y los archivos principales de la aplicación v0.16.
- Se documentó la arquitectura existente y las limitaciones verificadas.
- Se añadió la landing pública independiente en `web/`.
- Se conectó la landing con la aplicación existente mediante enlaces relativos.
- Se añadieron validaciones para el sitio público y un workflow de GitHub Actions.
- Se preparó la vinculación del manifiesto PWA desde la aplicación.
- Se añadió un enlace desde la aplicación hacia la página pública.
- No se modificó la rama `main`.
- No se agregaron claves API ni servicios de pago.
