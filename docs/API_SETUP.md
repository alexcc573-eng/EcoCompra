# Configuración de APIs y servicios

## Estado actual

No se necesita ninguna clave API para la página pública ni para ejecutar el prototipo estático. No se agregaron secretos a esta rama.

La auditoría del repositorio no encontró configuración versionada de Cloudflare Workers/D1, ni proveedor de IA. El historial de trabajo menciona un proyecto Pages y una base `ecocompra-db`, pero sus bindings y permisos deben verificarse directamente en Cloudflare.

## Reglas para secretos

- Nunca colocar claves en `index.html`, `web/assets/site.js`, archivos públicos o commits.
- Usar Cloudflare Secrets/Variables en el Worker o entorno server-side.
- Mantener un archivo `.env.example` con nombres y valores ficticios, nunca credenciales reales.
- Revocar inmediatamente cualquier secreto publicado accidentalmente.
- No compartir claves por chat.

## Proveedores de IA

ECOAI todavía no está conectado. Antes de integrar un proveedor:
1. verificar licencia, términos, disponibilidad, privacidad y límites;
2. definir un adaptador de proveedor para poder sustituirlo;
3. definir modelo permitido por función;
4. establecer límites de solicitudes y gasto en backend;
5. registrar tokens y costo estimado;
6. mantener apagadas las llamadas de pago hasta autorización expresa.

El presupuesto de pruebas de OpenAI indicado en el plan es de hasta USD 2 y requiere autorización. No se ha consumido ni configurado en esta fase.

## Fuentes comerciales

Usar APIs oficiales, feeds o programas de afiliados autorizados. Cada adaptador debe manejar errores, cuotas, CORS, fecha de observación y URL de fuente. No automatizar evasión de CAPTCHA ni restricciones de acceso.