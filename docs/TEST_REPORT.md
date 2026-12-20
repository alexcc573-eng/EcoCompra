# Informe de pruebas

**Fecha de corte:** 20 de diciembre de 2026  
**Rama:** `feature/android-app`  
**Versión:** 0.19.0

## Validación automatizada — aprobada

Ejecución GitHub Actions: [50685041960](https://github.com/alexcc573-eng/EcoCompra/actions/runs/50685041960), estado **success**.
- [x] `npm run validate`.
- [x] `npm run test:photo`.
- [x] `npm run test:ecoai`.
- [x] Validación del HTML y del sitio público.
- [x] Pruebas EcoVision, incluidos origen nativo Android y CORS preflight.
- [x] Pruebas ECOAI: endpoint desactivado por defecto, validación de mensaje, rechazo de origen ajeno, ejecución de herramienta de búsqueda y CORS preflight Android.

Las pruebas usan respuestas simuladas para el proveedor. No acreditan llamadas reales facturadas ni precisión con fotografías reales.

## Compilación Android — aprobada

Ejecución GitHub Actions: [50685042020](https://github.com/alexcc573-eng/EcoCompra/actions/runs/50685042020), estado **success**.
- [x] Instalación de dependencias Node.
- [x] Preparación del bundle desde el `index.html` existente.
- [x] Generación del proyecto nativo con Capacitor.
- [x] Sincronización de plugins y recursos Android.
- [x] Compilación `assembleDebug`.
- [x] Carga del artefacto `ecocompra-android-debug`.

Artefacto:
- ID: `17390310607`.
- Tamaño del APK: 8,422,906 bytes (aprox. 8.1 MB).
- SHA-256 del APK: `01ca26429d196f3cbd8064f6244aaf13ebb91912eeb1586070f70a24c07c62dc`.
- Tipo: APK debug, no firmado para publicación en Play Store.

## Pendiente de validación física

- [ ] Instalar el APK en un teléfono Android.
- [ ] Abrir la app y verificar navegación.
- [ ] Probar cámara y permisos.
- [ ] Probar selección desde galería.
- [ ] Confirmar que la fotografía llega al flujo de EcoVision.
- [ ] Probar búsqueda, comparador, guardados y enlaces externos.
- [ ] Verificar rendimiento y cierre/reapertura de la app.

## Pendiente de producción

- Configurar binding D1 `ECOCOMPRA_DB` y aplicar `migrations/0001_ai_usage.sql`.
- Configurar `OPENAI_API_KEY` como Secret.
- Configurar `APP_ALLOWED_ORIGINS`, `PHOTO_AI_ENABLED` y `ECOAI_ENABLED`.
- Confirmar que Cloudflare Pages despliega las rutas de esta rama.
- Probar reconocimiento con fotografías reales y conversación ECOAI real.
- Revisar consumo, límites, privacidad y errores del proveedor.

**Alcance:** la validación automatizada y la compilación APK están aprobadas; la instalación en teléfono físico y la activación de IA en Cloudflare todavía no se han verificado.
