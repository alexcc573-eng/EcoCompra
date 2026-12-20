# Instrucciones para agentes — EcoCompra

## Antes de trabajar

1. Leer `docs/MASTER_PLAN.md`, `docs/PROJECT_STATE.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md`, `docs/NEXT_STEPS.md` y `docs/TEST_REPORT.md`.
2. Revisar el estado actual de Git y los últimos commits.
3. Trabajar en una rama de función; no escribir directamente en `main` salvo autorización expresa.
4. No repetir trabajo ya registrado ni asumir que el despliegue coincide con el repositorio.

## Reglas de implementación

- Preservar la aplicación PWA existente hasta contar con pruebas de regresión.
- No reemplazar el HTML monolítico de una sola vez.
- Separar presentación, dominio, adaptadores y persistencia gradualmente.
- No declarar activa una funcionalidad que solo esté diseñada o simulada.
- No inventar precios, disponibilidad, envíos, garantías, certificaciones o métricas ambientales.
- Mostrar fuente, fecha, variante y cobertura cuando corresponda.
- Mantener compatibilidad móvil, accesibilidad y rendimiento.
- Evitar dependencias innecesarias y servicios de pago no autorizados.

## Seguridad

- Nunca escribir secretos en archivos públicos, logs, commits o respuestas.
- No solicitar que el usuario comparta claves por chat.
- Validar todas las entradas en backend.
- Aplicar permisos mínimos, rate limiting y protección contra abuso.
- No evadir CAPTCHA, autenticación, cuotas ni restricciones de terceros.
- No almacenar datos personales sin necesidad, consentimiento y controles adecuados.

## Pruebas y documentación

- Ejecutar `npm run validate` después de cambios.
- Añadir pruebas para toda nueva lógica de dominio.
- No describir una prueba como aprobada si no se ejecutó y se observó su resultado.
- Al finalizar, actualizar CHANGELOG, PROJECT_STATE, NEXT_STEPS y TEST_REPORT.
- Registrar limitaciones, errores y pasos exactos para continuar.
- Usar commits descriptivos. Crear pull request hacia `main` solo después de validar.

## Comunicación

- Distinguir lo implementado, lo probado, lo desplegado y lo pendiente.
- Explicar bloqueos con precisión.
- No afirmar que Cloudflare, D1, tiendas o IA están conectados sin evidencia técnica.