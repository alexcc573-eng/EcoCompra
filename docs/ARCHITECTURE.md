# Arquitectura de EcoCompra

## 1. Dos modos de ejecución, una sola aplicación

EcoCompra mantiene `index.html` como interfaz y lógica compartida.

| Componente | Web/PWA | Android APK |
|---|---|---|
| Interfaz | Aplicación existente | La misma aplicación empaquetada con Capacitor |
| Búsqueda de catálogos | Cloudflare Pages Functions opcional | HTTP nativo directo desde el teléfono |
| Búsqueda web ampliada | Brave Search opcional | Accesos directos oficiales y API pública de Mercado Libre cuando responde |
| ECOAI | Puede usar Responses API en web | ECOAI Local, sin IA remota |
| Reconocimiento fotográfico | Servicio de IA web opcional | OCR y etiquetado de imagen locales con ML Kit |
| Datos personales | Almacenamiento local | Almacenamiento local |
| Base de datos | No obligatoria | No existe dependencia de base de datos |

**Requisito de Android:** las consultas comerciales y el análisis local no pasan por un servidor propio de EcoCompra. No se requiere D1, Firebase, Supabase, una API key de EcoCompra ni un catálogo central.

## 2. Búsqueda directa desde Android

El puente nativo `android-app/src/mobile-bridge.js` llama a `EcoRetailPlugin` mediante `registerPlugin("EcoRetail")`. El plugin Java utiliza `HttpURLConnection` desde el teléfono. Replica el mecanismo de red del APK 0.14 y evita depender de CORS del WebView. No existe un servidor de EcoCompra en esa ruta.

Catálogos VTEX públicos consultados directamente:
- Promart.
- plazaVea.
- Oechsle.
- Coolbox.
- Metro.
- Wong.

La aplicación normaliza los productos, variantes, vendedores, precios, moneda, disponibilidad y hora de consulta. Las ofertas se vuelven a solicitar en cada búsqueda; no se muestra el precio de una búsqueda anterior como si fuera actual.

Mercado Libre Perú se consulta mediante su API pública `/sites/MPE/search`. La respuesta puede estar sujeta a autenticación, límites o cambios de la plataforma; si no responde, EcoCompra no inventa resultados.

Para Falabella, Ripley, Sodimac, Tottus, Hiraoka, Amazon, eBay, AliExpress y Temu se muestran enlaces oficiales de búsqueda. Si una tienda no permite acceso directo a su catálogo, el usuario confirma el precio dentro de su publicación.

### Orden y validez de precios

- Solo se consideran importes positivos con moneda `PEN`.
- Las ofertas de marketplace se filtran a publicaciones nuevas en la búsqueda directa.
- Los precios se ordenan de menor a mayor dentro de las ofertas comparables.
- El costo de envío se muestra como desconocido cuando no está publicado.
- Se muestra la hora de observación y se recomienda confirmar stock, variante, garantía y total final.
- En Android, las ofertas históricas del catálogo de demostración se eliminan de la vista comercial para evitar confundirlas con precios actuales.

## 3. ECOAI Local

El módulo `android-app/src/local-ai.js` procesa la consulta en el dispositivo. Clasifica intenciones (compra, comparación, impacto ambiental, ISO y orientación), extrae la consulta de producto y prepara respuestas con los resultados reales obtenidos por el buscador local.

ECOAI Local puede:
- Lanzar una búsqueda de tiendas.
- Recomendar las ofertas recientes con precio en soles.
- Aplicar el presupuesto guardado localmente.
- Abrir el comparador.
- Explicar la metodología EcoScore y las limitaciones de evidencia.
- Indicar los documentos que se deben revisar para una certificación ISO.

Es un agente ligero basado en reglas y herramientas locales, no un LLM generativo grande. No envía conversaciones a OpenAI ni a otro servicio remoto desde Android.

## 4. Reconocimiento fotográfico local

Android integra:
- `capacitor-native-ocr`: lectura de texto con ML Kit, ejecutada en el dispositivo.
- `@capacitor-mlkit/image-labeling`: etiquetas generales de objetos e imágenes con modelo incluido en la app.
- La lectura de códigos de barras disponible en el WebView, y extracción/validación de GTIN cuando aparece impreso en el texto.

La aplicación combina texto OCR y etiquetas para proponer marca, modelo y categoría. El usuario puede corregir la identificación antes de iniciar una búsqueda directa. La clasificación de imagen reconoce categorías generales; no garantiza identificar un modelo exacto si la foto no contiene texto o código legible.

La foto no se envía a un servidor de EcoCompra en Android.

## 5. Comparador, EcoScore e ISO

- El comparador utiliza ofertas actuales recibidas desde los comercios y características con fuente.
- La evaluación ambiental utiliza evidencia documentada sobre consumo, materiales, reparabilidad y huella de ciclo de vida. Si no existe cobertura suficiente, muestra información insuficiente y no inventa una nota.
- La revisión ISO explica qué verificar: titular legal, número, norma y versión, alcance, sedes, certificador y vigencia. No certifica automáticamente una marca sin registro o documento verificable.
- Las fichas estáticas del proyecto pueden servir como referencia técnica, pero sus ofertas antiguas no se muestran como precios actuales en Android.

## 6. Datos personales sin base de datos

Favoritos, historial, preferencias y selección del comparador se conservan en `localStorage` del dispositivo.

Android no requiere:
- Cloudflare D1 ni binding `ECOCOMPRA_DB`.
- Migraciones SQL.
- Firebase o Supabase.
- Un servicio central de precios.
- Secrets de OpenAI o Brave.

Si en el futuro se solicita sincronización entre dispositivos o cuentas, se evaluará como una función opcional independiente, no como requisito de la búsqueda.

## 7. Funciones de servidor que siguen existiendo para la web

La PWA/web puede seguir utilizando Cloudflare Pages Functions:
- `GET /api/search-stores`
- `GET /api/search-web`
- `GET /api/status`
- `POST /api/ecoai`
- `POST /api/recognize-product`

Estas funciones no forman parte del camino de búsqueda, ECOAI o reconocimiento fotográfico del APK Android. Sus claves y configuración no son necesarias para la aplicación Android.

## 8. Fuente y compilación Android

- `index.html` es la fuente de interfaz compartida.
- `android-app/src/mobile-bridge.js` integra HTTP nativo, cámara, galería y apertura de enlaces externos.
- `android-app/src/local-ai.js` contiene la lógica local de ECOAI y el parser de fotografías.
- `android-app/scripts/prepare-web.mjs` prepara los archivos fuente para Vite y Capacitor.
- `android-app/www/` y `dist/` son generados; no deben editarse manualmente.
- La rama de trabajo es `feature/android-app`; `main` permanece sin modificar hasta una integración revisada.
