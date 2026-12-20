# Estado del proyecto EcoCompra

**Fecha de actualización:** 20 de diciembre de 2026  
**Rama:** `feature/android-app`  
**Versión de trabajo:** 0.22.0

## Cambio principal tras revisar el APK 0.14 compartido

El APK 0.14 no dependía de una base de datos de precios ni de un servidor de EcoCompra para las consultas comerciales. Su WebView interceptaba una ruta local y el código Android consultaba directamente las APIs públicas de Promart y plazaVea mediante `HttpURLConnection`.

La versión 0.22.0 adapta ese patrón a Capacitor con un plugin Android propio:

- `EcoRetailPlugin.java` hace solicitudes HTTPS GET desde el teléfono.
- `mobile-bridge.js` convierte las respuestas nativas en respuestas tipo Fetch.
- La app consulta los catálogos públicos al momento de cada búsqueda.
- En Android no se usa el catálogo sintético ni el historial local como resultados de búsqueda.
- Si las tiendas no responden, no se sustituyen sus precios por referencias guardadas.

## Fuentes de búsqueda en línea

- Catálogos VTEX públicos: Promart, plazaVea, Oechsle, Coolbox, Metro y Wong.
- API pública de Mercado Libre Perú, cuando permite la consulta.
- Wikidata para fichas generales y relaciones de producto.
- Open Food Facts, Open Beauty Facts, Open Pet Food Facts y Open Products Facts cuando se consulta por código de barras y la fuente tiene una ficha.

Para Falabella, Ripley, Sodimac, Tottus, Hiraoka, Amazon, eBay, AliExpress y Temu se conservan accesos directos oficiales cuando no existe una API pública conectada.

## Arquitectura sin servidor propio

- No se necesita Cloudflare Pages Functions, D1, Firebase, Supabase ni una base de datos remota.
- No se necesita una API key propia de EcoCompra.
- Los datos de cada búsqueda se reciben en memoria y se marcan con la hora de consulta.
- Favoritos, historial y preferencias siguen guardándose localmente en el teléfono. Ese almacenamiento local no es la fuente de los precios.

## ECOAI y reconocimiento

- ECOAI Local procesa la intención en el dispositivo y puede lanzar búsquedas en línea.
- Las recomendaciones de precios se basan en ofertas recién recibidas, no en historial.
- OCR y etiquetas de imagen se procesan en el teléfono con ML Kit.
- EcoScore e ISO no inventan una evaluación cuando faltan evidencias verificables.

## Validación pendiente

- [x] Añadido plugin nativo Android `EcoRetailPlugin`.
- [x] Añadido instalador idempotente para registrar el plugin en `MainActivity`.
- [x] El flujo de Android no utiliza el catálogo local como resultados de búsqueda.
- [x] El buscador de fuentes públicas y el de comercios usan el puente nativo.
- [x] Añadidas pruebas de regresión de la arquitectura sin servidor.
- [ ] Ejecutar CI y compilar el APK 0.22.0.
- [ ] Instalarlo en un teléfono real con conexión a internet.
- [ ] Probar consultas de productos en cada tienda y revisar los errores HTTP reales.
- [ ] Ajustar fuentes que bloqueen o limiten las peticiones directas.

La rama `main` permanece sin modificar hasta completar la prueba física.
