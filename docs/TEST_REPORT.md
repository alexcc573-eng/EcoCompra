# Informe de pruebas

**Fecha de corte:** 20 de diciembre de 2026  
**Rama:** `feature/android-app`  
**Versión:** 0.20.0

## Validación automatizada — aprobada

Ejecución GitHub Actions: [50687969076](https://github.com/alexcc573-eng/EcoCompra/actions/runs/50687969076), estado **success**.

- [x] `npm run validate`: HTML, scripts integrados y sitio público.
- [x] `npm run test:photo`: EcoVision, validación de imagen, reconocimiento simulado, CORS Android y rate limiting opcional sin D1.
- [x] `npm run test:ecoai`: activación, validación de mensajes, CORS, ejecución de herramientas y búsqueda simulada en tiendas/web sin D1.
- [x] `npm run test:stores`: consultas simultáneas a cinco catálogos, código EAN, fallos parciales, validación, rate limiting opcional y CORS Android.
- [x] `npm run test:web-search`: Brave simulado, precios PEN estructurados, configuración ausente, rate limiting opcional y CORS Android.
- [x] `npm run test:status`: estado de servicios sin base de datos y CORS Android.

Las pruebas de proveedores usan respuestas simuladas. No acreditan todavía disponibilidad real de APIs comerciales, consumo facturado de Brave/OpenAI ni precisión de fotografías reales.

## Arquitectura sin base de datos

- [x] Ningún endpoint requiere `ECOCOMPRA_DB`.
- [x] Se eliminó la migración D1 de uso.
- [x] Las ofertas se consultan en las fuentes externas al momento de buscar.
- [x] Favoritos, historial personal y preferencias se guardan localmente.
- [x] ECOAI y EcoVision devuelven tokens y costo estimado sin persistirlos.
- [x] Los bindings opcionales de Cloudflare Rate Limiting protegen los endpoints sin introducir una base de datos.

## Compilación Android

Ejecución GitHub Actions: [50687886973](https://github.com/alexcc573-eng/EcoCompra/actions/runs/50687886973).

- [x] Instalación de dependencias Node.
- [x] Preparación del bundle web desde la aplicación existente.
- [x] Generación del proyecto nativo con Capacitor.
- [x] Sincronización de plugins y recursos Android.
- [x] Compilación `assembleDebug` y carga del APK: aprobadas; artefacto `ecocompra-android-debug` disponible (ID `17391366175`, 8.1 MB).
- [ ] Instalar y probar en un teléfono Android real.

## Pendiente de activación y pruebas reales

- Configurar `BRAVE_SEARCH_API_KEY` y `WEB_SEARCH_ENABLED=true` para la búsqueda web ampliada.
- Configurar `OPENAI_API_KEY`, `ECOAI_ENABLED=true` y `PHOTO_AI_ENABLED=true` para las funciones inteligentes.
- Configurar `APP_ALLOWED_ORIGINS=https://appassets.androidplatform.net`.
- Confirmar que Cloudflare Pages despliega las funciones de esta rama.
- Probar búsquedas reales, conversaciones ECOAI y fotografías reales.
- Revisar cuotas, costo, privacidad y disponibilidad de los proveedores.
- Instalar el APK en Android y probar cámara, galería, navegación, tiendas y comparador.

**Alcance:** validación automatizada aprobada; la activación de Secrets en Cloudflare, las llamadas reales a proveedores y la prueba física del APK siguen pendientes.
