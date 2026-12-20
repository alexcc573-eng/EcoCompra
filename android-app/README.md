# EcoCompra para Android

**Versión de prueba:** 0.22.0  
**Paquete:** `com.ecocompra.app`  
**Tecnología:** Capacitor 8

Esta aplicación empaqueta la interfaz existente de EcoCompra. No crea una segunda app ni reemplaza la versión web.

## Arquitectura Android: sin servidor propio ni base de datos

En Android, las búsquedas salen directamente del teléfono hacia las fuentes públicas de cada comercio mediante `EcoRetailPlugin`, un puente nativo que usa `HttpURLConnection` en el propio teléfono, siguiendo el mecanismo del APK 0.14 que compartiste:

- No consulta Cloudflare Pages Functions ni ninguna API propia.
- No requiere Cloudflare D1, Firebase, Supabase ni una base de datos propia.
- No necesita una API key de EcoCompra ni un servicio backend.
- No guarda precios como catálogo permanente.
- En cada búsqueda vuelve a consultar las fuentes conectadas y muestra la hora de observación. En Android no usa el catálogo sintético ni los productos guardados como resultados de búsqueda.
- El catálogo de demostración y los registros guardados no se usan como resultados de búsqueda en Android. Si no hay una respuesta en línea, la aplicación informa que no obtuvo resultados en vez de rellenar con precios locales.

Los datos personales de la aplicación —favoritos, historial y preferencias— se guardan en el almacenamiento local del teléfono.

## Búsqueda directa de tiendas

La aplicación consulta en paralelo los catálogos VTEX públicos configurados:

- Promart.
- plazaVea.
- Oechsle.
- Coolbox.
- Metro.
- Wong.

También intenta consultar la API pública de búsqueda de Mercado Libre Perú. Si el marketplace rechaza la consulta o cambia sus permisos, la aplicación muestra el aviso correspondiente y conserva el enlace directo a su búsqueda.

Para otros comercios —Falabella, Ripley, Sodimac, Tottus, Hiraoka, Amazon, eBay, AliExpress y Temu— se muestran enlaces de búsqueda a sus páginas oficiales. Si una tienda no expone un catálogo público utilizable desde la aplicación, el precio se confirma al abrir su publicación; EcoCompra no inventa una cotización.

Los precios se muestran en soles cuando la fuente declara PEN. El costo de envío se indica como pendiente cuando la tienda no lo publica. El stock, la variante, la garantía y el precio final deben confirmarse en el comercio.

## ECOAI Local

ECOAI en Android funciona en el dispositivo, sin enviar conversaciones a OpenAI ni a otro servidor de IA.

Puede:
- Entender consultas de compra mediante clasificación local de intención.
- Extraer el producto o modelo de la pregunta.
- Lanzar búsquedas directas a tiendas.
- Recomendar las ofertas recientes más económicas que tengan precio verificable en PEN.
- Respetar el presupuesto local del perfil.
- Orientar sobre comparación, EcoScore y revisión de evidencia ISO.
- Evitar recomendar precios antiguos o referencias sin fecha.

**Alcance honesto:** ECOAI Local es un agente ligero basado en reglas y herramientas locales, no un modelo generativo grande como ChatGPT. Para esta versión de prueba prioriza privacidad, búsquedas reales y recomendaciones verificables. No afirma certificar marcas ni inventa una puntuación ambiental si faltan datos.

## Reconocimiento de productos por fotografía

La fotografía se analiza en el teléfono con modelos locales de Google ML Kit:

- OCR local para leer marca, modelo, códigos y texto de la etiqueta.
- Etiquetado de imagen para reconocer categorías generales (por ejemplo, celular, audífonos o laptop).
- Lectura local de códigos de barras cuando el dispositivo/navegador lo soporta.
- La consulta identificada se puede corregir antes de buscar en tiendas.

La foto no se envía a un servidor de EcoCompra. Google ML Kit puede recopilar métricas de rendimiento/uso del SDK según sus condiciones; esto es distinto de enviar la fotografía a EcoCompra. El reconocimiento puede ser aproximado: una imagen sin texto legible no siempre permite identificar el modelo exacto.

## Comparador, EcoScore, ISO e historial

- El comparador utiliza las ofertas obtenidas en la búsqueda actual.
- EcoScore conserva la metodología de evidencia del proyecto: consumo, materiales, reparabilidad y huella documentada. Si no hay evidencia suficiente, no asigna una nota global.
- ECOAI explica qué documentos se necesitan para verificar ISO. No declara una marca certificada sin un certificado vigente y trazable.
- Favoritos, historial de productos vistos y preferencias se mantienen localmente.

## Tiendas sin API pública

No todos los comercios permiten consultar sus precios desde una aplicación externa. EcoCompra no evita controles de acceso ni simula precios. En esos casos abre la búsqueda oficial del comercio para que el usuario compruebe el precio actualizado.

## Generar el APK de prueba

En GitHub Actions:
1. Abre el workflow **EcoCompra Android build** de la rama `feature/android-app`.
2. Descarga el artefacto `ecocompra-android-debug`.
3. Descomprime el ZIP e instala `app-debug.apk` en Android.

El APK debug es para pruebas, no está firmado para Play Store.

## Compilación local en Windows

Requisitos:
- Node.js 22.12 o superior.
- Android Studio.
- JDK 21.
- Android SDK.

Comandos:

```powershell
cd android-app
npm install
npm run setup:android
npm run build:apk
```

`www/` y `dist/` se generan desde los archivos fuente; no se editan manualmente.

## Servicios web separados

La versión web/PWA puede seguir utilizando las funciones Cloudflare ya existentes para Brave Search y OpenAI. Esa configuración no forma parte del APK Android. La aplicación Android no requiere configurar Secrets ni desplegar un servidor para sus búsquedas, ECOAI Local o reconocimiento local.
