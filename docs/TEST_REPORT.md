# Informe de pruebas

**Fecha de corte:** 20 de diciembre de 2026  
**Rama de trabajo:** `feature/android-app`  
**Versión:** 0.19.0

## Validación heredada de EcoCompra

La rama base `feature/ecoai-prototype` tenía una ejecución GitHub Actions verificada: **50682904461**, estado **success**.
- `npm run validate`: correcto en la rama base.
- `npm run test:photo`: seis pruebas EcoVision aprobadas en la rama base.
- Estas pruebas usan respuestas simuladas y no acreditan llamadas reales facturadas ni precisión con fotografías reales.

## Pruebas añadidas en esta rama

- [x] Se añadieron pruebas automatizadas para endpoint ECOAI: desactivado por defecto, validación de mensaje, rechazo de origen no permitido, ejecución de herramienta y CORS preflight Android.
- [x] Se añadieron pruebas para permitir el origen Capacitor en el endpoint EcoVision.
- [x] Se añadió un workflow de GitHub Actions para generar un APK debug desde el proyecto Capacitor.
- [ ] Ejecutar y verificar `npm run test:ecoai`.
- [ ] Ejecutar y verificar `npm run test:photo` tras los cambios CORS.
- [ ] Ejecutar `npm run validate` en esta rama.
- [ ] Verificar el workflow de compilación Android y descargar el artefacto APK.
- [ ] Instalar y probar en dispositivo Android real.

## Pendiente de producción

- Configurar binding D1 `ECOCOMPRA_DB` y aplicar `migrations/0001_ai_usage.sql`.
- Configurar `OPENAI_API_KEY` como Secret.
- Configurar `APP_ALLOWED_ORIGINS`, `PHOTO_AI_ENABLED` y `ECOAI_ENABLED`.
- Confirmar que Cloudflare Pages despliega ambas rutas API.
- Probar reconocimiento con fotografías reales y conversación ECOAI real.
- Revisar consumo, límites, privacidad y errores del proveedor.

**Alcance:** todavía no se afirma que el APK se haya generado o instalado ni que las funciones IA estén activas en producción. Las pruebas nuevas están escritas, pero requieren ejecución de CI para marcarse como aprobadas.
