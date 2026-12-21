# Estado del proyecto EcoCompra

**Fecha de corte:** 20 de diciembre de 2026  
**Rama de trabajo:** `main`  
**Rama de desarrollo:** `feature/ecoai-prototype`  
**Versión de esta rama:** 0.18.0

## Corrección de búsqueda comercial

- [x] Detectado que la búsqueda web dependía de llamadas directas del navegador a cinco APIs VTEX; un bloqueo CORS podía dejar visible solo el catálogo local.
- [x] Añadido `GET /api/search-stores` en Cloudflare Pages Functions para consultar las tiendas desde el servidor.
- [x] La interfaz web utiliza el endpoint del mismo origen y combina los resultados externos con las referencias locales.
- [x] La búsqueda mantiene resultados parciales si una tienda no responde.
- [x] Añadidas pruebas automatizadas del proxy de tiendas.
- [ ] Confirmar en Cloudflare que la rama de despliegue incluye la carpeta `functions/`.
- [ ] Probar en la URL pública búsquedas de productos que no estén en el catálogo local.
- [x] Añadida búsqueda web ampliada opcional con Brave Search, fuera del catálogo local y de las cinco tiendas conectadas.
- [x] Añadido panel de resultados externos y accesos a Mercado Libre, Falabella, Ripley, Sodimac, Tottus, Hiraoka, Amazon, eBay, AliExpress y Temu.
- [x] Los precios de páginas web solo se muestran como referencia cuando el índice entrega datos estructurados en PEN; se advierte que deben confirmarse en la tienda.
- [x] Añadidos límites de consumo por IP y globales mediante D1 para la búsqueda web.
- [ ] Configurar `BRAVE_SEARCH_API_KEY`, `WEB_SEARCH_ENABLED=true` y límites en Cloudflare Pages.
- [ ] Confirmar en Cloudflare que la rama de despliegue incluye `functions/`.
- [ ] Probar en la URL pública búsquedas de productos que no estén en el catálogo local.

## Implementación EcoVision

- [x] Endpoint `POST /api/recognize-product` en Cloudflare Pages Functions.
- [x] Integración de análisis de imágenes mediante Responses API y `gpt-6-luna`.
- [x] Compresión de fotografías en el navegador y vista previa.
- [x] Integración en la pantalla Escanear y acceso rápido desde la búsqueda.
- [x] Resultado visual con marca/modelo/categoría, observaciones, confianza estimada y búsqueda editable.
- [x] Lectura local opcional de códigos EAN/UPC como señal complementaria.
- [x] Migración D1 para registrar tokens, coste estimado y estado de solicitudes.
- [x] Validación de origen, formato, tamaño, límites y errores.
- [x] Pruebas automatizadas del endpoint.
- [x] Workflow de GitHub Actions ampliado para ejecutar las pruebas.
- [x] Verificar GitHub Actions en la rama actual (ejecución 50682904461: success; 6 pruebas EcoVision aprobadas).
- [ ] Configurar binding D1 `ECOCOMPRA_DB` en Cloudflare Pages.
- [ ] Aplicar la migración en la base remota.
- [ ] Configurar el secreto `OPENAI_API_KEY` y las variables de activación.
- [x] Añadido endpoint `GET /api/status` para mostrar si EcoVision y la búsqueda web están activados.
- [x] La pantalla Escanear muestra el estado real del servicio sin exponer secretos.
- [ ] Configurar binding D1 `ECOCOMPRA_DB`, migración remota y secreto `OPENAI_API_KEY`.
- [ ] Activar `PHOTO_AI_ENABLED=true` en Cloudflare Pages después de verificar la configuración.
- [ ] Verificar despliegue real y probar con fotografías reales en móvil/escritorio.

La versión 0.18.0 fue integrada en `main` mediante el PR #1. Las pruebas de validación del código integrado finalizaron correctamente. La publicación en Cloudflare Pages todavía está pendiente: el workflow de producción se ejecutó, pero omitió los pasos de despliegue porque no están configurados los secretos `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` y `CLOUDFLARE_PAGES_PROJECT` en GitHub Actions. No se afirma que exista una URL pública actualizada hasta verificar un despliegue real.

## Auditoría inicial del repositorio

Repositorio: `alexcc573-eng/EcoCompra`

La rama principal conserva la aplicación original. Esta evolución se desarrolla de forma aislada en `feature/ecoai-prototype`.

### Funciones existentes identificadas

- Búsqueda y exploración del catálogo.
- Comparación de productos y precios.
- Vistas de tiendas, importaciones y cupones.
- Reseñas y consulta de evidencias.
- Comparadores por precio, materiales y análisis integral.
- Pantalla de metodología.
- Almacenamiento local mediante localStorage.
- Lectura de códigos de barras cuando el navegador soporta BarcodeDetector.

Estas funciones se han identificado en el código; no se certifica aquí que todas las fuentes externas respondan en producción.

## Limitaciones conocidas

- La aplicación principal todavía concentra gran parte de su CSS y JavaScript en un HTML monolítico.
- El backend general, autenticación y sincronización de cuentas siguen pendientes. La búsqueda consulta seis catálogos directos, Mercado Libre y un endpoint de descubrimiento web con DuckDuckGo/Bing; Brave es opcional. Los resultados web no sustituyen cotizaciones verificadas de cada comercio.
- EcoVision y la búsqueda web dependen de que Cloudflare Pages despliegue la carpeta `functions/` y tenga los bindings y secretos configurados.
- El reconocimiento visual es orientativo y puede equivocarse; el usuario debe revisar marca, modelo y variante.
- La salida visual no verifica autenticidad, materiales internos, certificaciones ISO, impacto ambiental, precios ni disponibilidad.
- Las consultas a tiendas dependen de CORS, APIs y políticas de terceros.

## Estructura verificada y añadida

- `index.html`: aplicación principal.
- `web/`: página pública independiente.
- `functions/api/recognize-product.js`: endpoint EcoVision.
- `migrations/0001_ai_usage.sql`: tabla de uso de IA.
- `scripts/photo-recognition.test.mjs`: pruebas del endpoint.
- `scripts/validate.mjs` y `scripts/validate-site.mjs`: validadores.
- `.github/workflows/validate.yml`: validación y pruebas automáticas.
- `.github/workflows/deploy-cloudflare-preview.yml`: publicación de producción desde `main` y previews desde ramas feature, una vez configurados los secretos de Cloudflare.
- `sw.js`: caché PWA v0.20.

## Reglas de trabajo

- No modificar `main` sin una revisión explícita.
- No publicar claves API ni credenciales.
- No declarar despliegue exitoso sin consultar el estado real.
- No afirmar que las pruebas pasan hasta verificar el workflow.
- No inventar precios, certificaciones, datos ambientales ni resultados de búsqueda.


## 2026-12-21 — Búsqueda web alineada al APK 0.23.0

- [x] Se identificó la diferencia funcional: la versión web dependía de Brave Search, que no funcionaba sin una clave configurada, mientras que el flujo móvil incluía descubrimiento general mediante DuckDuckGo.
- [x] Se añadió búsqueda server-side con DuckDuckGo HTML, respaldo DuckDuckGo Lite y segundo respaldo Bing.
- [x] Brave queda como proveedor opcional; no se requiere una clave para el descubrimiento básico.
- [x] Se normalizan hasta 10 resultados web con título, dominio, descripción y enlace.
- [x] Los resultados de buscador no se presentan como precios confirmados.
- [x] Se añadieron pruebas para DuckDuckGo, DuckDuckGo Lite, bloqueo temporal, CORS y límites.
- [x] Ejecutar GitHub Actions en la rama de corrección (39 pruebas aprobadas, 0 fallidas).
- [x] Verificar los endpoints del preview desplegado desde Cloudflare Pages: 48 fichas brutas (8 por cada uno de los 6 comercios) y 10 resultados de DuckDuckGo para «audifonos».
- [x] Confirmar el flujo del proxy web hacia los seis catálogos y el descubrimiento web general; queda pendiente la revisión visual manual del usuario.


### Diagnóstico de producción — Cloudflare Pages Functions

- [x] Se identificó el fallo que dejaba vacías las búsquedas: los endpoints usaban `redirect: "error"`, modalidad que no estaba habilitada para la fecha de compatibilidad del Worker y provocaba un `TypeError` antes de consultar las fuentes externas.
- [x] Se cambió a `redirect: "follow"` en búsqueda directa de tiendas, Mercado Libre, descubrimiento web y herramientas de búsqueda de ECOAI.
- [x] Se añadieron aserciones para evitar que vuelva a introducirse `redirect: "error"`.
- [ ] Volver a desplegar el preview y confirmar que los seis catálogos responden desde Cloudflare.


**Resultado de smoke test real (2026-12-21):** el preview Cloudflare respondió con 8 fichas de Promart, 8 de plazaVea, 8 de Oechsle, 8 de Coolbox, 8 de Metro y 8 de Wong; DuckDuckGo devolvió 10 resultados para «audifonos».

## 2026-12-21 — Ampliación de cobertura de búsqueda

- [x] Los catálogos directos consultan hasta 24 productos por petición y pueden probar hasta tres variantes de búsqueda cuando la consulta inicial devuelve pocos resultados; se combinan hasta 48 fichas por tienda sin duplicar páginas.
- [x] El navegador procesa todas las fichas recibidas, no solo las primeras 8/24.
- [x] Se conservan fichas que la tienda publica sin precio; aparecen como «Sin precio disponible» y no se convierten en cotizaciones.
- [x] Se suavizó el filtro de coincidencia para aceptar coincidencias parciales de marca y características, manteniendo la coincidencia estricta de números/modelos y evitando confundir accesorios con el dispositivo.
- [x] La búsqueda web agrega resultados de DuckDuckGo HTML/Lite y Bing, y Brave opcional, en lugar de detenerse en el primer proveedor con resultados parciales.
- [x] La búsqueda web usa variantes escalonadas, ordena por relevancia y devuelve hasta 24 resultados con fuente identificable.
- [x] La interfaz muestra 18 resultados al inicio y permite cargar 18 adicionales.
- [x] GitHub Actions: 47 pruebas aprobadas, 0 fallidas.
- [x] Smoke test real del preview para «audifonos»: 121 fichas brutas de los seis catálogos (24 Promart, 24 plazaVea, 24 Oechsle, 24 Coolbox, 13 Metro y 12 Wong) y 20 resultados web agregados.
- [x] Despliegue del preview y prueba de búsqueda completados correctamente.
- [ ] Revisión visual y de relevancia por parte del usuario con sus productos concretos; la cobertura de buscadores externos puede variar según indexación y límites de terceros.


## 2026-12-21 — Búsqueda por modelo y enriquecimiento de fichas web

- [x] La búsqueda de catálogos genera variantes de modelo: consulta exacta, marca + código y código + modificadores. Para «POCO X8 Pro Max» consulta también «POCO X8» y «X8 Pro Max».
- [x] La expansión de catálogos comprueba coincidencias fuertes del modelo y no se detiene solo porque una consulta amplia devolvió muchas fichas irrelevantes.
- [x] Se amplió el vocabulario de categorías y sinónimos para periféricos, monitores, cocina, cuidado personal, calzado, mochilas y otros grupos.
- [x] La búsqueda web prioriza relevancia y continúa con variantes cuando no encuentra suficientes coincidencias del modelo.
- [x] Se añadieron lectores de JSON-LD y metadatos Open Graph en páginas de comercios reconocidos para extraer marca, modelo, imagen y precio PEN verificable.
- [x] Las fichas web estructuradas/enriquecidas pueden aparecer en la cuadrícula principal junto a resultados de tiendas, diferenciando sus precios de las cotizaciones directas.
- [x] GitHub Actions: última validación completa consultada, 53 pruebas aprobadas y 0 fallidas.
- [x] Preview anterior: seis catálogos devolvieron 121 fichas brutas para «audifonos».
- [ ] El descubrimiento web puede recibir bloqueos temporales de DuckDuckGo/Bing. El smoke test del preview ahora registra la consulta «POCO X8 Pro Max» y permite advertir del bloqueo sin declarar una búsqueda vacía como fallo del despliegue.
- [ ] Revisión manual pendiente de «POCO X8 Pro Max» y de categorías variadas en el preview; no se fusiona a `main` hasta aprobación.


## 2026-12-21 — Ajuste final de cobertura y presentación de modelos exactos

- [x] Las búsquedas de modelos consultan también dominios específicos de Xiaomi, Falabella, Mercado Libre y Ripley.
- [x] La coincidencia exacta puede reconocer el modelo tanto en el título como en el URL de la ficha comercial.
- [x] Las fichas de modelo exacto pueden aparecer en la cuadrícula principal aunque la tienda no publique JSON-LD o precio; se muestran sin cotización.
- [x] Las búsquedas genéricas puntúan sinónimos de categoría (por ejemplo, audífonos/auriculares) y filtran páginas de poca relevancia.
- [x] Se añadió acceso directo al catálogo oficial Xiaomi Perú en búsquedas POCO/Xiaomi/Redmi/celulares.
- [x] Se extraen precios explícitos S/ desde la página consultada y vendedor cuando el comercio los publica; no se toman precios de snippets.
- [x] Validación automatizada más reciente: 55 pruebas aprobadas, 0 fallidas.
- [x] Preview: seis catálogos devolvieron 121 fichas brutas para «audifonos».
- [x] Último smoke del preview: 6 coincidencias exactas para POCO X8 Pro Max en Xiaomi, Ripley, Falabella y Mercado Libre; una página pudo enriquecerse y ninguna expuso un precio extraíble en esa ejecución. Las fichas sin precio se muestran sin cotización.
- [ ] El descubrimiento web puede ser limitado temporalmente por motores externos; una ejecución anterior devolvió cero resultados por bloqueo. No se debe presentar como cobertura garantizada.
- [ ] El usuario debe revisar el preview y comprobar POCO X8 Pro Max, además de productos de categorías distintas, antes de fusionar a `main`.
