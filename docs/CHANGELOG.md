## Última comprobación de preview — POCO X8 Pro Max

- La última búsqueda web devolvió 6 coincidencias exactas de producto en Xiaomi, Ripley, Falabella y Mercado Libre.
- Una página se enriqueció; no se pudo extraer un precio PEN en esa ejecución, por lo que las fichas permanecen sin cotización.
- El sistema informa cuando los buscadores limitan temporalmente la consulta y no inventa productos ni precios.

## 2026-12-21 — Filtro exacto y fichas web en cuadrícula

- Se añadieron búsquedas dirigidas a Xiaomi oficial, Falabella, Mercado Libre, Ripley y Hiraoka cuando se consulta un modelo numérico.
- Se reconoce el modelo en el título o URL de páginas comerciales confiables.
- Las fichas exactas pueden aparecer en la cuadrícula aunque no tengan precio/metadatos; se muestran sin cotización.
- Las búsquedas genéricas puntúan sinónimos de categorías para ampliar resultados.
- Se extraen precios S/ y vendedor desde páginas consultadas cuando se publican explícitamente.
- Validación: 55 pruebas aprobadas, 0 fallidas; preview con 121 fichas brutas en seis catálogos para «audifonos».
- El descubrimiento web puede variar por bloqueos temporales de terceros; una ejecución encontró 7 coincidencias POCO exactas y la última fue limitada.

## 2026-12-21 — Búsqueda por modelo y enriquecimiento de productos web

- Se añadieron variantes por marca + código y modelo sin marca; ejemplo: «POCO X8 Pro Max» también consulta «POCO X8» y «X8 Pro Max».
- Se amplió el vocabulario de categorías y sinónimos para productos más allá de celulares y audio.
- Se mejoró la prioridad por relevancia para que una página comercial exacta no quede enterrada por un precio menor de otra coincidencia.
- Se consulta la página de producto en comercios reconocidos y se extraen datos JSON-LD/Open Graph.
- Los precios web solo se muestran si la ficha o metadatos declaran moneda PEN.
- Las fichas web enriquecidas pueden entrar en la cuadrícula principal, junto a resultados directos; stock, vendedor y envío web quedan por confirmar.
- Se añadió smoke test de preview para POCO X8 Pro Max, tolerando límites temporales de motores de búsqueda.
- Validación automatizada: 53 pruebas aprobadas, 0 fallidas en el último ciclo completo consultado.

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
