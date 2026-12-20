# Changelog

## 2026-12-20 — EcoCompra Android y agente ECOAI (v0.19.0)

- Se creó `android-app/` como una aplicación Android separada basada en Capacitor.
- El empaquetado reutiliza la aplicación web existente de la raíz; no duplica ni reemplaza su interfaz.
- Se añadió acceso nativo a cámara y galería con Capacitor Camera, reutilizando el flujo EcoVision existente.
- Se configuró el origen Android de Capacitor y la resolución de API hacia Cloudflare Pages.
- Se creó `POST /api/ecoai` con Responses API y herramientas internas para búsqueda, comparación, escáner, evaluación ambiental, evidencia ISO y costo total.
- Se añadieron límites de uso, registro de tokens/costo y validación de origen mediante D1.
- Se conectó la interfaz ECOAI existente al nuevo endpoint, manteniendo una respuesta local transparente cuando el servicio no está activado.
- Se añadió CORS restringido para `https://appassets.androidplatform.net` en EcoVision y ECOAI.
- Se añadieron pruebas para ECOAI y preflight Android, además de un workflow para compilar el APK debug.
- La generación e instalación del APK y la activación real de los endpoints siguen pendientes de validación en Android/Cloudflare.

## 2026-12-20 — EcoVision: reconocimiento mediante fotografía

- Se incorporó el endpoint server-side `POST /api/recognize-product` con Cloudflare Pages Functions.
- Se conectó la Responses API con `gpt-6-luna` para analizar imágenes y devolver marca, modelo, categoría, texto visible y una búsqueda sugerida.
- Se integró el reconocimiento visual en la pantalla Escanear y en el acceso rápido de fotografía.
- Se añadió compresión de imagen en el navegador, vista previa, resultado editable y acción para buscar coincidencias.
- Se mantuvo la lectura local de códigos de barras como pista complementaria y como alternativa de búsqueda.
- Se añadió la migración D1 `0001_ai_usage.sql` para registrar tokens, coste estimado y estado de solicitudes sin guardar fotografías ni IP en texto plano.
- Se añadieron límites de solicitudes, validación de entradas y manejo controlado de errores.
- Se incorporaron pruebas automatizadas para el endpoint y su integración en GitHub Actions.
- La activación de producción sigue pendiente de verificar el binding D1, el secreto de OpenAI y el despliegue de Cloudflare Pages.

## 2026-12-20 — Fase 0 y Fase 1 inicial

- Se creó la rama `feature/ecoai-prototype` desde `main`.
- Se auditó la estructura y los archivos principales de la aplicación v0.16.
- Se documentó la arquitectura existente y las limitaciones verificadas.
- Se añadió la landing pública independiente en `web/`.
- Se conectó la landing con la aplicación existente mediante enlaces relativos.
- Se añadieron validaciones para el sitio público y un workflow de GitHub Actions.
- Se preservó la aplicación original en la rama principal.
