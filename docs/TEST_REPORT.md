# Informe de pruebas

**Fecha de corte:** 20 de diciembre de 2026  
**Rama:** `feature/android-app`  
**Versión:** 0.20.0

## Validación automatizada — aprobada

Ejecución GitHub Actions: [50687527411](https://github.com/alexcc573-eng/EcoCompra/actions/runs/50687527411), estado **success**.

- [x] `npm run validate`: HTML, scripts integrados y sitio público.
- [x] `npm run test:photo`: validación de EcoVision, reconocimiento simulado, CORS Android y control de uso opcional sin D1.
- [x] `npm run test:ecoai`: activación, validación de mensajes, CORS, llamadas a herramientas y búsqueda simulada en tiendas/web sin D1.
- [x] `npm run test:stores`: consultas simultáneas a cinco catálogos, código EAN, errores parciales, validación y CORS Android.
- [x] `npm run test:web-search`: consulta Brave simulada, lectura de precios PEN estructurados, configuración ausente, límites opcionales y CORS Android.

Las pruebas de proveedor utilizan respuestas simuladas. No acreditan todavía disponibilidad real de las APIs de las tiendas, consumo facturado de Brave/OpenAI ni precisión de fotografías reales.

## Arquitectura sin base de datos

- [x] Ningún endpoint requiere `ECOCOMPRA_DB`.
- [x] Se eliminó la migración D1 de uso.
- [x] Búsquedas de tiendas y web se ejecutan al momento de la consulta.
- [x] Los favoritos y preferencias se conservan localmente en el dispositivo.
- [x] ECOAI y EcoVision devuelven el consumo estimado de la solicitud, sin persistirlo.
- [x] Los bindings opcionales de Cloudflare Rate Limiting pueden proteger endpoints sin una base de datos.

## Compilación Android

Ejecución GitHub Actions: [50687527412](https://github.com/alexcc573-eng/EcoCompra/actions/runs/50687527412).

- [x] Instalación de dependencias Node.
- [x] Preparación del bundle web desde la aplicación existente.
- [x] Generación del proyecto nativo con Capacitor.
- [x] Sincronización de plugins y recursos Android.
- [ ] Compilación `assembleDebug` y carga del APK: en proceso al corte de este informe.
- [ ] Instalar y probar en un teléfono Android real.

## Pendiente de activación y pruebas reales

- Configurar `BRAVE_SEARCH_API_KEY` y `WEB_SEARCH_ENABLED=true` para la búsqueda web ampliada.
- Configurar `OPENAI_API_KEY`, `ECOAI_ENABLED=true` y `PHOTO_AI_ENABLED=true` para las funciones inteligentes.
- Configurar `APP_ALLOWED_ORIGINS=https://appassets.androidplatform.net`.
- Confirmar que Cloudflare Pages despliega las funciones de esta rama.
- Probar búsquedas reales, conversaciones ECOAI y fotografías reales.
- Revisar cuotas, costo, privacidad y disponibilidad de los proveedores.
- Instalar el APK en Android y probar cámara, galería, navegación, tiendas y comparador.

**Alcance:** validación automatizada aprobada; la disponibilidad de proveedores externos, la activación de Secrets en Cloudflare y la prueba física del APK siguen pendientes.
