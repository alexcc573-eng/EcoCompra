# Arquitectura de EcoCompra

## 1. Arquitectura actual

EcoCompra utiliza una arquitectura ligera, sin base de datos central obligatoria:

- **Web/PWA:** `index.html`, manifiesto y service worker.
- **Android:** Capacitor empaqueta la misma aplicación web; no mantiene una segunda interfaz.
- **Datos locales:** favoritos, historial de productos vistos y preferencias se guardan en el dispositivo mediante `localStorage`.
- **API/BFF:** Cloudflare Pages Functions consulta fuentes comerciales y proveedores de IA desde el servidor.
- **Fuentes externas:** catálogos VTEX de tiendas peruanas y proveedor de búsqueda web.
- **IA:** OpenAI Responses API para ECOAI y EcoVision.

La búsqueda de productos no depende de una base de datos propia. Los resultados se solicitan a las fuentes externas cuando el usuario realiza una consulta.

## 2. Endpoints implementados

| Endpoint | Función | Dependencias |
|---|---|---|
| `GET /api/search-stores?q=` | Consulta Promart, plazaVea, Oechsle, Coolbox y Metro en paralelo | APIs públicas de catálogos; sin D1 |
| `GET /api/search-web?q=` | Descubre fichas de producto y páginas comerciales en internet | `BRAVE_SEARCH_API_KEY`; sin D1 |
| `GET /api/status` | Informa qué servicios están habilitados | Variables de entorno; sin D1 |
| `POST /api/ecoai` | Agente conversacional y ejecución de herramientas | `OPENAI_API_KEY`, `ECOAI_ENABLED=true`; sin D1 |
| `POST /api/recognize-product` | Identificación visual de productos | `OPENAI_API_KEY`, `PHOTO_AI_ENABLED=true`; sin D1 |

Los endpoints permiten el origen nativo de Capacitor `https://appassets.androidplatform.net` mediante CORS restringido.

## 3. Búsqueda de tiendas

1. El usuario introduce nombre, marca, modelo o código de barras.
2. La aplicación consulta `/api/search-stores`.
3. Cloudflare Pages consulta en paralelo los catálogos públicos de las cinco tiendas integradas.
4. Cada tienda puede responder de manera independiente; un fallo parcial no cancela las demás.
5. La aplicación normaliza los productos, agrupa variantes y ordena ofertas comparables por precio.
6. Se muestran fuente y fecha de consulta; el usuario confirma stock, garantía y envío en la tienda.

La aplicación también ofrece enlaces directos de búsqueda a marketplaces y comercios adicionales. No se presenta un enlace como si fuera una cotización confirmada.

## 4. Búsqueda web ampliada

1. La búsqueda principal inicia en paralelo la consulta de tiendas y la búsqueda web.
2. `/api/search-web` consulta Brave Search desde el servidor.
3. Se filtran URLs HTTPS y resultados de comercios/productos relevantes.
4. Solo se muestra un precio cuando los datos estructurados de la página declaran la moneda PEN.
5. Los resultados se muestran con tienda, enlace, fecha y advertencia de confirmar el precio final.

La búsqueda web ampliada requiere una clave Brave. Si no está configurada, la consulta directa a las cinco tiendas sigue operativa.

## 5. ECOAI y herramientas

ECOAI no se limita a responder con texto. Cuando el usuario pregunta por precios o dónde comprar, el modelo puede ejecutar:

- `search_retail_stores`: llama a la búsqueda en tiendas.
- `search_web_products`: llama a la búsqueda web ampliada.
- `open_product_search`: abre los resultados completos dentro de EcoCompra.
- `open_product_comparator`: abre el comparador.
- `open_product_scanner`: abre el escáner.
- `get_environmental_checklist`: organiza criterios ambientales.
- `check_iso_evidence`: enumera evidencia ISO necesaria, sin certificar una marca.
- `calculate_total_cost`: suma precio, envío y otros cargos conocidos.

El agente recibe un historial acotado enviado por el cliente. No guarda conversaciones en un servidor.

## 6. EcoVision

1. La cámara nativa o galería entrega la fotografía al flujo de escaneo existente.
2. La aplicación comprime la imagen y puede leer un código de barras localmente.
3. La imagen se envía a `/api/recognize-product`.
4. Cloudflare llama a OpenAI con la clave guardada como Secret.
5. La respuesta normalizada muestra identificación y confianza estimada.
6. El usuario corrige la identificación si hace falta y lanza la búsqueda en tiendas.

No se guarda la fotografía en EcoCompra. La identificación visual no demuestra especificaciones internas ni certificaciones.

## 7. EcoScore, ISO y comparación

- El comparador utiliza los productos y ofertas obtenidos en la búsqueda.
- EcoScore solo debe asignarse cuando la metodología y los datos ambientales cubren los criterios necesarios; si faltan datos, se debe mostrar sin puntaje.
- La revisión ISO organiza los datos del certificado y exige evidencia trazable y vigente. La versión actual no consulta automáticamente todos los registros de certificadores.
- No se deduce que un producto sea ecológico o que una marca esté certificada solo por su apariencia o publicidad.

## 8. Sin base de datos obligatoria

No se requiere:
- Cloudflare D1.
- Binding `ECOCOMPRA_DB`.
- Migraciones SQL.
- Una base de datos para consultar tiendas o internet.

Favoritos, preferencias e historial personal permanecen en el dispositivo. Solo si en el futuro se solicita iniciar sesión, sincronizar datos entre dispositivos, compartir listas o mantener historial centralizado se evaluará una base de datos, como una mejora opcional y con aprobación del proyecto.

Los bindings opcionales `STORE_SEARCH_LIMITER`, `WEB_SEARCH_LIMITER`, `ECOAI_LIMITER` y `PHOTO_AI_LIMITER` de Cloudflare Rate Limiting pueden proteger los endpoints sin introducir una base de datos.

## 9. Seguridad, costo y límites

- Las claves OpenAI y Brave se guardan en Secrets de Cloudflare.
- Se validan origen, método, tamaño de petición y formatos.
- Las consultas a proveedores tienen timeout y límites de resultados.
- El consumo de IA se devuelve como estimación por respuesta; no se persiste.
- Se deben configurar límites de gasto en los paneles de cada proveedor y, si se desea, bindings de Rate Limiting.
- Los datos de tiendas pueden cambiar; siempre se muestra la fecha de observación.

## 10. Fuente común de la aplicación

La rama `feature/android-app` mantiene `index.html` como fuente común. Los archivos de `android-app/www/` y `dist/` se generan desde la raíz; no deben editarse manualmente. La rama `main` permanece sin modificar hasta una integración revisada.
