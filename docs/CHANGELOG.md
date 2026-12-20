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


## 2026-12-20 — Panel de evidencia ISO en fichas de producto

- Añadido un bloque de certificaciones y normas ambientales en la ficha detallada de cada producto.
- Diferencia ISO 14001 (sistema de gestión de la organización) de una certificación del artículo individual.
- Explica ISO 14020 e ISO 14025 sin presentarlas como sellos automáticos.
- Incluye acceso a IAF CertSearch y documentación oficial de ISO.
- Estado conservador: «Sin certificado verificado para este modelo» cuando no hay número, alcance y vigencia contrastados; no interpreta la falta de datos como ausencia de certificación.
- La consulta automática con API de certificación queda pendiente; el panel enlaza al registro público para verificación manual.
