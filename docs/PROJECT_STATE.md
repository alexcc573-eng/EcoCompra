# Estado del proyecto EcoCompra

**Fecha de actualización:** 20 de diciembre de 2026  
**Rama:** `feature/android-app`  
**Versión de trabajo:** 0.21.0

## Decisión principal

La aplicación Android debe buscar y analizar desde el propio dispositivo. No debe depender de un servidor ni de una base de datos de EcoCompra para consultar productos, recomendar ofertas, ejecutar ECOAI Local o reconocer fotografías.

## Aplicación Android

- [x] Mantener la interfaz y lógica existentes de EcoCompra; no reconstruir desde cero.
- [x] Incorporar HTTP nativo con CapacitorHttp para consultar tiendas directamente desde Android.
- [x] Desactivar el proxy server-side en el flujo Android; la versión web puede conservar sus funciones Cloudflare.
- [x] Consultar catálogos públicos de Promart, plazaVea, Oechsle, Coolbox, Metro y Wong en cada búsqueda.
- [x] Añadir intento de consulta directa a la API pública de Mercado Libre Perú.
- [x] Mostrar enlaces oficiales para Falabella, Ripley, Sodimac, Tottus, Hiraoka, Amazon, eBay, AliExpress y Temu cuando no hay API directa utilizable.
- [x] Ocultar en Android los precios de referencia antiguos del catálogo local.
- [x] Volver a consultar precios al buscar y al abrir la ficha; no presentar snapshots como precios vigentes.
- [x] Mantener favoritos, historial y preferencias en almacenamiento local.
- [x] Abrir enlaces comerciales externos con el navegador nativo.

## ECOAI Local

- [x] Añadir motor local de intención y extracción de producto.
- [x] Conectar ECOAI Local con la búsqueda directa de tiendas.
- [x] Recomendar ofertas recientes con precio PEN verificable y aplicar presupuesto local.
- [x] Orientar sobre comparación, EcoScore y evidencia ISO.
- [x] Evitar envío de conversaciones a OpenAI desde Android.
- [ ] Validar calidad de respuestas con preguntas reales en un teléfono.

**Alcance:** ECOAI Local es un agente ligero basado en reglas y herramientas locales, no un LLM generativo completo. Es una primera versión para probar privacidad, búsqueda real y recomendaciones verificables.

## Reconocimiento fotográfico local

- [x] Añadir OCR local mediante `capacitor-native-ocr` / ML Kit.
- [x] Añadir etiquetas generales de imagen mediante `@capacitor-mlkit/image-labeling`.
- [x] Extraer marca, modelo, categoría y códigos impresos cuando la foto contiene información legible.
- [x] Enviar la consulta reconocida al buscador directo.
- [x] Evitar enviar fotografías a un servidor desde Android.
- [ ] Probar fotos de cajas, etiquetas, productos y códigos de barras en distintos teléfonos.

**Alcance:** el etiquetado de imagen reconoce categorías generales; no garantiza identificar un modelo exacto si la foto no muestra texto o código legible.

## Comparador, EcoScore e ISO

- [x] Mantener comparador de ofertas actuales y características con fuente.
- [x] Mantener metodología ambiental conservadora: sin puntaje cuando falta evidencia.
- [x] ECOAI Local explica requisitos de verificación ISO y no declara certificaciones sin evidencia.
- [ ] Validar comparaciones y resultados ambientales con productos reales.

## Sin base de datos

- [x] No se requiere Cloudflare D1, Firebase, Supabase ni catálogo central.
- [x] No se requiere una API key propia de EcoCompra en el APK.
- [x] No se requiere despliegue de Cloudflare para búsquedas, ECOAI Local o reconocimiento local.
- [x] Las consultas comerciales obtienen datos nuevos de las fuentes externas al momento de buscar.

## Validación y distribución

- [x] Añadir pruebas unitarias de ECOAI Local y extracción de texto fotográfico.
- [x] Añadir pruebas de regresión para confirmar la arquitectura Android sin servidor.
- [ ] Esperar CI de la versión 0.21.0.
- [ ] Descargar el artefacto APK debug de GitHub Actions.
- [ ] Instalar y probar en teléfono Android físico.
- [ ] Ajustar fallos reales de tiendas, cámara, galería, permisos y navegación.
- [ ] Preparar una versión release firmada solo después de las pruebas.

La rama `main` permanece sin modificar hasta una integración revisada.
