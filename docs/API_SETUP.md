# Configuración de APIs y servicios de EcoCompra

## Arquitectura elegida: búsqueda en la red, sin base de datos obligatoria

EcoCompra no necesita una base de datos central para buscar productos ni comparar las ofertas disponibles en las tiendas. La aplicación consulta fuentes externas en el momento de la búsqueda y guarda preferencias y favoritos en el dispositivo mediante `localStorage`.

**No se requiere Cloudflare D1, `ECOCOMPRA_DB` ni ejecutar migraciones para que funcionen las búsquedas, ECOAI o EcoVision.** El código ya no consulta D1.

## Búsqueda en tiendas peruanas — sin clave y sin base de datos

Endpoint: `GET /api/search-stores?q=producto`

Implementación: `functions/api/search-stores.js`.

Consulta en paralelo los catálogos públicos VTEX de:
- Promart.
- plazaVea.
- Oechsle.
- Coolbox.
- Metro.
- Wong.

El endpoint consulta los catálogos al momento de buscar, devuelve resultados parciales si alguna tienda no responde y no guarda los productos en una base de datos. Los precios se interpretan como publicados en la tienda; el envío depende del distrito y se confirma en el comercio.

La aplicación web y Android llaman al mismo endpoint de Cloudflare Pages. Esto evita depender del CORS de cada tienda desde el navegador o WebView. El endpoint responde con `Cache-Control: no-store`; el service worker nunca guarda respuestas `/api/`.

## Mercado Libre — consulta directa en cada búsqueda

Endpoint: `GET /api/search-marketplace?q=producto`.

Consulta la API pública de Mercado Libre Perú, filtra publicaciones nuevas en soles y ordena las ofertas por precio. No necesita clave API, D1 ni guardar productos. La hora de consulta se devuelve con cada respuesta; stock, vendedor y envío deben confirmarse en el anuncio.

## Búsqueda ampliada en internet — DuckDuckGo por defecto

Endpoint: `GET /api/search-web?q=producto`

Implementación: `functions/api/search-web.js`.

La web reproduce y amplía el flujo de búsqueda general del APK 0.23.0:
- Consulta DuckDuckGo HTML y DuckDuckGo Lite, y agrega resultados de Bing en vez de detenerse cuando el primer buscador devuelve algunos resultados.
- Brave Search se agrega cuando se configura su clave; no es obligatorio.
- Amplía la consulta con términos concisos, sinónimos y anclas de modelo: «POCO X8 Pro Max» también consulta «POCO X8» y «X8 Pro Max».
- Si un modelo numérico no tiene coincidencias exactas, prueba consultas dirigidas a dominios de Xiaomi oficial, Falabella, Mercado Libre, Ripley y Hiraoka.
- Filtra páginas irrelevantes en búsquedas de modelos; acepta coincidencias exactas en el título o en el URL de una ficha de comercio reconocido.
- Devuelve hasta 24 resultados web, con título, dominio, descripción, imagen, enlace y proveedor cuando están disponibles.
- Consulta páginas de producto y extrae JSON-LD, Open Graph y precios visibles explícitos en soles para recuperar marca, modelo, imagen, vendedor y precio.
- Solo muestra precios web cuando la página/ficha declara PEN o un precio visible con S/; nunca usa fragmentos del buscador como precio.
- Las fichas web con modelo exacto pueden incorporarse a la cuadrícula principal incluso si la tienda no expone metadatos; en ese caso se muestran sin precio.
- Stock, vendedor final, entrega y vigencia se deben confirmar en el comercio. Si DuckDuckGo/Bing limitan temporalmente la consulta, se conserva la búsqueda directa y el acceso a Xiaomi oficial.

No requiere D1 ni una base de datos de productos. `WEB_SEARCH_ENABLED=false` permite desactivar la búsqueda ampliada; si la variable no existe, DuckDuckGo y Bing permanecen disponibles. `BRAVE_SEARCH_API_KEY` es opcional.

## ECOAI — agente con herramientas reales

Endpoint: `POST /api/ecoai`.

Implementación: `functions/api/ecoai.js`.

ECOAI usa Responses API y puede:
- Consultar en directo los seis catálogos peruanos mediante `search_retail_stores`.
- Consultar resultados web mediante `search_web_products`.
- Abrir la búsqueda completa, el comparador y el escáner.
- Orientar la evaluación ambiental sin inventar EcoScore.
- Organizar la evidencia necesaria para revisar una certificación ISO, sin afirmar que está verificada.
- Calcular el costo total cuando el usuario proporciona precio, envío y otros cargos.

Para activar ECOAI se necesita `OPENAI_API_KEY` como Secret y `ECOAI_ENABLED=true`. No necesita D1. Devuelve el uso de tokens y un costo estimado en la respuesta, pero no persiste conversaciones ni registros de consumo.

## EcoVision — reconocimiento por fotografía

Endpoint: `POST /api/recognize-product`.

Implementación: `functions/api/recognize-product.js`.

La aplicación comprime la fotografía en el dispositivo y envía la imagen para identificar marca, modelo, categoría y texto visible. El resultado se puede corregir antes de iniciar la búsqueda en tiendas.

Para activar el reconocimiento se necesita:
- Secret `OPENAI_API_KEY`.
- Variable `PHOTO_AI_ENABLED=true`.

No necesita D1. No guarda las fotografías ni las conversaciones en EcoCompra. El análisis visual no demuestra materiales internos, autenticidad, certificaciones, impacto ambiental, precio ni disponibilidad.

## Variables y Secrets de Cloudflare Pages

Configura estos valores en el entorno que realmente despliega la rama de EcoCompra:

| Nombre | Tipo | Valor / uso |
|---|---|---|
| `OPENAI_API_KEY` | Secret | Clave privada para ECOAI y EcoVision |
| `BRAVE_SEARCH_API_KEY` | Secret opcional | Mejora la búsqueda; DuckDuckGo funciona sin esta clave |
| `APP_ALLOWED_ORIGINS` | Variable | `https://appassets.androidplatform.net` |
| `ECOAI_ENABLED` | Variable | `true` cuando se autorice activar ECOAI |
| `PHOTO_AI_ENABLED` | Variable | `true` cuando se autorice activar EcoVision |
| `WEB_SEARCH_ENABLED` | Variable opcional | No definir para usar DuckDuckGo; `false` desactiva la búsqueda web |
| `ECOAI_MODEL` | Variable opcional | `gpt-6-luna` por defecto |

No agregues `ECOCOMPRA_DB`, no crees una base D1 y no ejecutes migraciones.

### Control de consumo sin base de datos

Los endpoints aceptan bindings opcionales de Cloudflare Rate Limiting:
- `STORE_SEARCH_LIMITER`.
- `ECOAI_LIMITER`.
- `PHOTO_AI_LIMITER`.
- `WEB_SEARCH_LIMITER`.

DuckDuckGo puede aplicar controles anti-automatización o limitar temporalmente las solicitudes. En ese caso EcoCompra muestra un aviso y conserva los enlaces a comercios; no intenta resolver CAPTCHA ni evadir bloqueos.

Son controles opcionales del servicio, no una base de datos. Si no se configuran, los límites del proveedor y los controles de gasto de las cuentas OpenAI/Brave deben revisarse desde sus respectivos paneles. Antes de activar servicios facturables, establece límites de gasto y prueba con pocas consultas.

## Android y CORS

El paquete Capacitor utiliza por defecto `https://ecocompra.pages.dev` como API base. Si el proyecto Pages usa otro dominio, compila Android con:

```powershell
$env:VITE_ECOCOMPRA_API_BASE="https://tu-dominio.pages.dev"
npm run build
```

Cloudflare debe permitir el origen `https://appassets.androidplatform.net` mediante `APP_ALLOWED_ORIGINS`. La clave de OpenAI y la de Brave permanecen exclusivamente en Cloudflare; nunca se incluyen en el APK.

## Estado y comprobación

Endpoint: `GET /api/status`.

Devuelve qué servicios están activados sin consultar una base de datos. Comprueba también que Cloudflare Pages despliegue los archivos de `functions/api/` de esta rama; tener el código en GitHub no significa que ya esté publicado.

## Reglas de fuentes y privacidad

- Consultar APIs públicas, feeds o programas de afiliados autorizados.
- No evadir CAPTCHA ni restricciones de acceso.
- Mostrar tienda, enlace, fecha de consulta y estado de disponibilidad cuando la fuente lo proporcione.
- El precio web indexado puede estar desactualizado; confirmar en la tienda.
- No inventar costo de envío, stock, garantía, materiales, ISO ni EcoScore.
- No colocar secretos en HTML, JavaScript público, commits, APK ni mensajes de chat.


## Compatibilidad de fetch en Cloudflare Workers

Los proxies de tiendas, marketplace, búsqueda web y ECOAI usan `redirect: "follow"`. No deben usar `redirect: "error"` con la configuración de compatibilidad actual: Cloudflare documenta que esa modalidad requiere habilitar `fetch_redirect_error` antes del 22 de diciembre de 2026 y puede rechazar la solicitud antes de enviarla. Seguir redirecciones permite que las tiendas completen sus redirecciones públicas normales.
