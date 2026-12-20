# Informe de pruebas

**Fecha de corte:** 20 de diciembre de 2026  
**Rama de trabajo:** `feature/android-app`  
**Versión:** 0.19.0

## Validación automatizada — aprobada

Ejecución GitHub Actions: **50684903330**, estado **success**.
- [x] `npm run validate`: correcto.
- [x] `npm run test:photo`: correcto.
- [x] `npm run test:ecoai`: correcto.
- [x] Validación del HTML y del sitio público: correcta.
- [x] Pruebas de EcoVision, incluidos el origen nativo Android y CORS preflight: correctas.
- [x] Pruebas de ECOAI: desactivado por defecto, validación de mensaje, rechazo de origen ajeno, ejecución de herramienta de búsqueda y CORS preflight Android.

Las pruebas usan respuestas simuladas para el proveedor de IA. No acreditan todavía llamadas reales facturadas ni precisión de reconocimiento con fotografías reales.

## Compilación Android

En las ejecuciones Android de GitHub Actions:
- [x] Instalación de dependencias Node.
- [x] Preparación del bundle web desde el `index.html` existente.
- [x] Generación del proyecto nativo con Capacitor.
- [x] Sincronización de plugins y recursos Android.
- [ ] Compilación `assembleDebug` y carga del APK: en proceso en GitHub Actions.
- [ ] Instalar y probar en dispositivo Android real.

No se considera entregado un APK hasta que el paso `Build debug APK` termine correctamente y el artefacto esté disponible.

## Pendiente de producción

- Configurar binding D1 `ECOCOMPRA_DB` y aplicar `migrations/0001_ai_usage.sql`.
- Configurar `OPENAI_API_KEY` como Secret.
- Configurar `APP_ALLOWED_ORIGINS`, `PHOTO_AI_ENABLED` y `ECOAI_ENABLED`.
- Confirmar que Cloudflare Pages despliega las rutas de esta rama o indicar la URL de preview en `VITE_ECOCOMPRA_API_BASE`.
- Probar reconocimiento con fotografías reales y conversación ECOAI real.
- Revisar consumo, límites, privacidad y errores del proveedor.

**Alcance:** las pruebas de código están aprobadas; la compilación final del APK, la instalación en teléfono y la activación de IA en Cloudflare todavía no se han verificado.
