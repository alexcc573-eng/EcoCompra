# Configuración de APIs y servicios

## Estado actual

EcoVision ya tiene una implementación inicial en esta rama:
- Endpoint: `POST /api/recognize-product`.
- Función: `functions/api/recognize-product.js` (Cloudflare Pages Functions).
- Modelo: `gpt-6-luna`, con entrada de texto e imagen.
- Registro de uso y límites: Cloudflare D1 mediante el binding `ECOCOMPRA_DB`.
- Migración: `migrations/0001_ai_usage.sql`.
- La aplicación comprime la imagen en el dispositivo antes de enviarla y no guarda la fotografía en EcoCompra.
- La función queda desactivada si `PHOTO_AI_ENABLED` no es exactamente `true`.

La implementación está versionada, pero no se declara activa en producción: el binding D1, el secreto y el despliegue de Pages deben configurarse y comprobarse en la cuenta Cloudflare del proyecto.

## Activación de EcoVision en Cloudflare Pages

1. Confirma que el proyecto Pages esté conectado al repositorio y que el despliegue use la rama que contiene esta implementación. Un cambio en GitHub no demuestra por sí solo que ya esté publicado.
2. En la configuración de Pages, agrega un binding de D1 con el nombre exacto `ECOCOMPRA_DB` y selecciona la base de datos `ecocompra-db` (o la base que el proyecto decida utilizar).
3. Aplica la migración `migrations/0001_ai_usage.sql` a la base remota. Con Wrangler autenticado y la base creada, se puede ejecutar:
   `npx wrangler d1 execute ecocompra-db --remote --file=migrations/0001_ai_usage.sql`
4. En Variables y Secrets del entorno de Pages, agrega `OPENAI_API_KEY` como **Secret**. Nunca la pongas en HTML, JavaScript público, commits ni mensajes de chat.
5. Agrega estas variables no secretas:
   - `PHOTO_AI_ENABLED=true` (solo después de verificar los pasos anteriores).
   - `PHOTO_AI_HOURLY_LIMIT=8` (límite por dirección IP anonimizada).
   - `PHOTO_AI_DAILY_LIMIT=50` (límite global diario del endpoint).
6. Despliega de nuevo y prueba desde la URL real de Pages con una fotografía de producto. Comprueba la respuesta, el registro en D1 y los logs del Worker/Pages Function.

Si aún no se han configurado el secreto, el binding o la migración, deja `PHOTO_AI_ENABLED` sin definir o en `false`. El endpoint responderá sin llamar al proveedor de IA.

## Modelo y coste

La integración usa `gpt-6-luna` en la Responses API. La tarifa estándar publicada para el modelo es USD 0.10 por millón de tokens de entrada y USD 0.50 por millón de tokens de salida; los tokens de imagen se incluyen en el consumo de entrada según el procesamiento de la imagen. El coste real depende del tamaño, detalle y contenido de cada fotografía, por lo que no se promete un coste fijo por escaneo.

La API registra tokens y un coste estimado en `ai_usage`. Los límites iniciales son 8 solicitudes por hora por IP anonimizada y 50 solicitudes totales por día. Son límites de protección iniciales, no una garantía de presupuesto. Revisa el consumo real y reduce los límites antes de abrir el servicio a más usuarios.

## Privacidad y seguridad

- La imagen se comprime en el navegador y se transmite al proveedor para el análisis visual.
- EcoCompra no guarda la fotografía ni el prompt completo en D1.
- Se envía `store: false` en la solicitud a Responses API; revisa también las políticas de datos y retención vigentes del proveedor.
- La dirección IP no se guarda en texto plano: se usa un hash para aplicar el límite por hora.
- El endpoint valida método, origen, tamaño, formato, errores del proveedor y límites de uso.
- La clave API solo existe como secreto del servidor.
- La respuesta visual es orientativa. No demuestra autenticidad, materiales internos, certificaciones ISO, impacto ambiental, precio ni disponibilidad.

## Reglas para secretos y proveedores

- Nunca colocar claves en `index.html`, `web/assets/site.js`, archivos públicos o commits.
- Usar Cloudflare Secrets/Variables en el entorno server-side.
- No compartir claves por chat.
- No activar llamadas de pago hasta que el responsable del proyecto autorice el gasto y revise los límites.
- Mantener adaptadores desacoplados para poder sustituir al proveedor sin rehacer la interfaz.

## Fuentes comerciales

Usar APIs oficiales, feeds o programas de afiliados autorizados. Cada adaptador debe manejar errores, cuotas, CORS, fecha de observación y URL de fuente. No automatizar evasión de CAPTCHA ni restricciones de acceso.


## ECOAI — agente conversacional con herramientas

La rama `feature/android-app` añade el endpoint `POST /api/ecoai`:
- Usa Responses API con el modelo predeterminado `gpt-6-luna` (configurable con `ECOAI_MODEL`: `gpt-6-luna`, `gpt-6.1-terra` o `gpt-6.2-sol`).
- Ejecuta herramientas internas controladas: abrir búsqueda, comparador y escáner; devolver una lista de verificación ambiental; revisar qué evidencia ISO falta; calcular el costo total.
- Recibe hasta ocho mensajes previos y contexto limitado de presupuesto, ciudad y prioridad.
- No almacena el texto completo de las conversaciones; registra uso y tokens en la tabla D1 `ai_usage`.
- Tiene límites por IP anonimizada y un límite diario global.
- Se mantiene desactivado mientras `ECOAI_ENABLED` no sea exactamente `true`.

Variables adicionales:
- `ECOAI_ENABLED=true` (solo después de verificar D1 y el secreto).
- `ECOAI_MODEL=gpt-6-luna` (opcional; modelo de menor costo por defecto).
- `ECOAI_HOURLY_LIMIT=20`.
- `ECOAI_DAILY_LIMIT=200`.
- `APP_ALLOWED_ORIGINS=https://appassets.androidplatform.net` para permitir solicitudes desde el contenedor Android Capacitor.

## CORS para Android

EcoVision y ECOAI aceptan el origen propio de Pages y el origen nativo de Capacitor `https://appassets.androidplatform.net`. Si el identificador del host Android cambia, actualiza `APP_ALLOWED_ORIGINS` en Cloudflare. No uses comodines. La clave `OPENAI_API_KEY` permanece exclusivamente en Cloudflare.
