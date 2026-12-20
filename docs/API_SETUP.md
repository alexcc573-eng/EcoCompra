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

## Búsqueda comercial de tiendas

El endpoint `GET /api/search-stores?q=...` consulta desde Cloudflare Pages Functions las APIs públicas de catálogo de Promart, plazaVea, Oechsle, Coolbox y Metro. No necesita clave API ni binding D1. En la web, el navegador llama al endpoint del mismo origen para evitar bloqueos CORS al consultar directamente cada tienda.

Para que funcione en producción, el proyecto Pages debe desplegar la carpeta `functions/` desde la raíz configurada del repositorio. Si Pages está configurado para publicar únicamente una subcarpeta estática o se usa carga directa sin incluir Functions, la ruta devolverá 404 y habrá que ajustar la configuración de despliegue. La búsqueda no se limita al catálogo local: combina las referencias locales con las respuestas actuales de las tiendas conectadas.

## Publicación de una vista previa

Se añadió el workflow `.github/workflows/deploy-cloudflare-preview.yml`. Cuando se sube un cambio a `feature/ecoai-prototype`, intenta publicar una vista previa en Cloudflare Pages. Para habilitarlo, agrega en Settings → Secrets and variables → Actions estos secretos del repositorio:
- `CLOUDFLARE_API_TOKEN`: token con permiso Cloudflare Pages Edit para la cuenta.
- `CLOUDFLARE_ACCOUNT_ID`: identificador de la cuenta.
- `CLOUDFLARE_PAGES_PROJECT`: nombre exacto del proyecto Pages.

El workflow no imprime los valores. Si faltan, omite el despliegue y deja una nota en el resumen de Actions. El despliegue de la rama feature es una vista previa, no reemplaza la versión de producción en `main`.

En el proyecto Cloudflare Pages, el directorio raíz debe incluir `index.html` y la carpeta `functions/`. Configura también los bindings y secretos descritos en las secciones de EcoVision y búsqueda web. Después del despliegue, visita la URL de preview y comprueba `/api/status`, `/api/search-stores?q=audifonos` y `/api/recognize-product`.

## Búsqueda web ampliada

La interfaz incorpora un segundo nivel de descubrimiento mediante `GET /api/search-web?q=...`:
- Consulta el índice web de Brave para encontrar páginas de producto y comercios que no estén en el catálogo local ni entre las cinco tiendas conectadas por VTEX.
- Prioriza resultados con datos estructurados de producto y solo muestra un precio como referencia si la página declara explícitamente moneda PEN.
- Los precios y el stock encontrados por el índice web no se consideran cotizaciones en tiempo real; la ficha de origen debe confirmarlos.
- Incluye accesos de búsqueda a Mercado Libre, Falabella, Ripley, Sodimac, Tottus, Hiraoka, Amazon, eBay, AliExpress y Temu.

Para activar el proveedor en Cloudflare Pages:
1. Crea una clave de Brave Search API en su panel oficial y guárdala como Secret `BRAVE_SEARCH_API_KEY`.
2. Agrega `WEB_SEARCH_ENABLED=true` como variable no secreta.
3. Mantén el binding D1 `ECOCOMPRA_DB` y aplica la migración `migrations/0001_ai_usage.sql`; el endpoint registra las consultas y limita el consumo.
4. Configura `WEB_SEARCH_HOURLY_LIMIT=8` y `WEB_SEARCH_DAILY_LIMIT=30` como valores iniciales.
5. Despliega de nuevo y comprueba `GET /api/status` para confirmar que `broadWebSearch` aparece activo.

La tarifa publicada por Brave Search es USD 5 por 1.000 solicitudes e incluye USD 5 en créditos mensuales. El límite global inicial de 30 consultas por día mantiene el uso en torno a 900 solicitudes al mes, dentro de esos créditos si no se consumen en otros servicios. Comprueba el plan y el consumo real en el panel de Brave antes de abrir el acceso.

Si no se configura la clave, la aplicación conserva la búsqueda directa de las cinco tiendas conectadas y muestra accesos externos a otros comercios; no inventa precios ni presenta enlaces externos como cotizaciones verificadas.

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
