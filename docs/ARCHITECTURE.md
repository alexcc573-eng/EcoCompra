# Arquitectura de EcoCompra

## 1. Arquitectura observada en el repositorio

### Cliente actual

- Aplicación estática servida desde `index.html`.
- CSS y JavaScript integrados en el documento principal.
- Datos y preferencias locales mediante `localStorage`.
- Manifiesto PWA en `manifest.webmanifest`.
- Service worker en `sw.js`.
- Recursos vectoriales en `assets/`.
- Consultas a fuentes públicas de conocimiento desde el navegador.
- Búsqueda comercial web mediante `GET /api/search-stores`, que consulta desde Pages Functions las APIs públicas de seis tiendas peruanas.
- Descubrimiento web mediante `GET /api/search-web`, que agrega DuckDuckGo, Bing y, si está configurado, Brave Search para encontrar páginas fuera de los catálogos directos.
- Estado de servicios mediante `GET /api/status`; no revela secretos y permite mostrar el estado real de activación en la pantalla de escaneo.
- La app Android empaquetada conserva su adaptador nativo para los conectores de tiendas.

### Ausencias generales

La aplicación todavía no dispone de un backend general, autenticación de usuarios, sincronización de cuentas ni persistencia completa de productos. Hay dos endpoints específicos en Pages Functions: búsqueda comercial y reconocimiento fotográfico; no equivalen todavía a una API de dominio completa.

## 2. Estructura relevante

```text
/
├── index.html
├── manifest.webmanifest
├── sw.js
├── functions/
│   └── api/
│       ├── recognize-product.js
│       ├── search-stores.js
│       ├── search-web.js
│       └── status.js
├── migrations/
│   └── 0001_ai_usage.sql
├── scripts/
│   ├── validate.mjs
│   ├── validate-site.mjs
│   └── photo-recognition.test.mjs
├── web/
│   ├── index.html
│   └── assets/
│       ├── site.css
│       └── site.js
└── docs/
```

## 3. Búsqueda comercial — flujo implementado

1. El usuario escribe un nombre, marca, modelo o código.
2. La aplicación conserva el catálogo local como referencia y realiza la búsqueda comercial en paralelo.
3. En web, el navegador consulta el endpoint del mismo origen `GET /api/search-stores?q=...`.
4. Pages Functions consulta las APIs públicas de catálogo VTEX de Promart, plazaVea, Oechsle, Coolbox, Metro y Wong desde el servidor, evitando depender de las políticas CORS del navegador. Cada tienda devuelve hasta 24 productos por consulta; cuando la búsqueda inicial es escasa, el servidor prueba consultas concisas o sinónimos y combina hasta 48 fichas sin duplicar páginas.
5. En paralelo, el endpoint `GET /api/search-web` agrega resultados de DuckDuckGo HTML/Lite y Bing; Brave Search se agrega cuando su clave opcional está configurada. La consulta se expande con sinónimos, anclas de modelo y consultas `site:` para Xiaomi, Falabella, Mercado Libre, Ripley y Hiraoka.
6. Para búsquedas con modelo numérico, se filtran resultados que no coinciden con el modelo en el título o URL de una página de comercio reconocida.
7. Para resultados de comercios reconocidos, el servidor consulta la página de producto y extrae JSON-LD, Open Graph, precio visible en soles y vendedor cuando están publicados. Los fragmentos de buscador nunca se convierten en precios.
8. Los resultados web se muestran en un panel separado; las fichas estructuradas, enriquecidas o de modelo exacto también se integran en la cuadrícula principal, incluso sin precio. La disponibilidad, el vendedor final y el envío quedan por confirmar.

9. La interfaz añade accesos externos para Mercado Libre, Falabella, Ripley, Sodimac, Tottus, Hiraoka, Amazon, eBay, AliExpress y Temu; para consultas POCO/Xiaomi/Redmi/celulares añade el catálogo oficial Xiaomi Perú.
10. Si una fuente falla o los buscadores limitan la consulta, se conservan los resultados directos y los enlaces externos.
11. La app Android empaquetada mantiene el adaptador nativo/directo existente.

El endpoint de tiendas y el descubrimiento web no dependen de D1 ni almacenan un catálogo cerrado. Los límites de uso pueden aplicarse mediante bindings opcionales de Cloudflare Rate Limiting. Brave es opcional; la búsqueda general funciona con DuckDuckGo y Bing.

## 4. EcoVision — flujo implementado

1. La interfaz permite tomar una fotografía o seleccionar un archivo.
2. El navegador muestra una vista previa y comprime la imagen a JPEG antes de enviarla.
3. Si el navegador admite BarcodeDetector, intenta leer EAN/UPC localmente y envía el código como pista opcional.
4. La interfaz envía la imagen al endpoint `POST /api/recognize-product`.
5. Cloudflare Pages Functions valida origen, método, tamaño, tipo de imagen, límites de uso y configuración.
6. El endpoint consulta la tabla D1 `ai_usage`, calcula el hash de la IP y registra la solicitud.
7. La Responses API de OpenAI analiza la imagen con `gpt-6-luna`.
8. El endpoint normaliza la respuesta para devolver nombre, marca, modelo, categoría, búsqueda sugerida, texto visible, observaciones y confianza estimada.
9. La interfaz muestra el resultado para revisión y permite editar la búsqueda antes de consultar tiendas.

### Contrato del endpoint

- Ruta: `POST /api/recognize-product`.
- Estado seguro de servicios: `GET /api/status`.
- Descubrimiento web opcional: `GET /api/search-web`.
- Entrada JSON: `image` (data URL JPEG/PNG/WEBP), `barcode` opcional.
- Salida: `{ ok: true, product, usage }` o un error con código estable.
- Secret: `OPENAI_API_KEY`.
- Variables: `PHOTO_AI_ENABLED`, `PHOTO_AI_HOURLY_LIMIT`, `PHOTO_AI_DAILY_LIMIT`.
- Binding D1: `ECOCOMPRA_DB`.
- Tabla: `ai_usage`.

### Límites y privacidad

- Máximo de imagen procesada: 2 MB; el cliente reduce la resolución a un máximo de 1600 px por lado.
- Máximo del archivo original en el navegador: 15 MB.
- Límite inicial: 8 solicitudes por hora por IP anonimizada y 50 globales por día.
- No se almacenan fotografías ni prompts completos en D1.
- Se registra el consumo de tokens y un coste estimado.
- La fotografía se transmite al proveedor para el análisis. `store: false` evita guardar la respuesta como objeto de Responses, pero no sustituye la revisión de las políticas de datos del proveedor.
- Los resultados visuales no prueban especificaciones internas, autenticidad, certificaciones ni impacto ambiental.

La activación en producción depende de configurar y comprobar el binding D1, el secreto y el despliegue de Pages.

## 5. Arquitectura objetivo

Separar el sistema en capas:

1. **Presentación:** sitio público y PWA.
2. **API/BFF:** endpoints del servidor; validación, autorización, rate limiting y orquestación.
3. **Dominio:** productos, variantes, ofertas, comparaciones, EcoScore, certificaciones y alertas.
4. **Adaptadores:** proveedores de tiendas, catálogos, fuentes ambientales, certificadores y modelos de IA.
5. **Persistencia:** productos, variantes, fuentes, precios observados, usuarios y auditoría.
6. **Tareas programadas:** actualización autorizada de ofertas, historial y alertas.
7. **Observabilidad:** errores, tiempos, límites y consumo de IA.

## 6. Selección tecnológica

La selección final debe seguir la compatibilidad y el costo real:
- Cloudflare Pages para servir el sitio y la PWA.
- Cloudflare Pages Functions / Workers para endpoints server-side.
- Cloudflare D1 como opción inicial de base de datos relacional de bajo costo, sujeto a verificar bindings y límites.
- PostgreSQL/Supabase como alternativa si el modelo de datos, autenticación o consultas requieren capacidades que D1 no cubra adecuadamente.
- JavaScript modular para la evolución gradual del cliente.
- GitHub Actions para validaciones automáticas.
- Adaptadores desacoplados para modelos de IA y fuentes comerciales.

## 7. Datos y trazabilidad

Cada oferta debe incluir como mínimo:
- producto y variante exacta;
- tienda y vendedor cuando esté disponible;
- precio y moneda;
- costo de envío e impuestos conocidos;
- URL de fuente;
- fecha/hora de observación;
- estado de disponibilidad y cómo se confirmó.

Los datos ambientales deben guardar método, unidad, alcance, fuente, fecha y cobertura. Las certificaciones deben distinguir titular, organismo, alcance, ubicación y vigencia.

## 8. Seguridad

- Secretos solo en variables protegidas del servidor.
- Nunca insertar claves privadas en HTML, JavaScript del navegador o Git.
- Validar entradas, origen y permisos en cada endpoint.
- Aplicar rate limiting y límites de gasto para IA.
- Minimizar datos personales y permitir su eliminación.
- Separar rol de administrador y usuario.
- Registrar operaciones administrativas sin almacenar contraseñas ni tokens.
- No ejecutar scraping que viole términos, CAPTCHA o controles de acceso.


## 9. Paridad de búsqueda web con APK 0.23.0

La versión web utiliza Cloudflare Pages Functions como proxy del lado del servidor para evitar depender de CORS del navegador. El endpoint de descubrimiento general usa DuckDuckGo HTML y DuckDuckGo Lite como respaldo, sin requerir una clave de pago. Brave queda como proveedor opcional. Los resultados de buscadores son pistas de navegación, no cotizaciones confirmadas; no se extraen ni inventan precios de fragmentos de texto.
