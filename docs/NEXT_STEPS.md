# Próximos pasos de EcoCompra 0.22.0

## 1. Compilar la nueva arquitectura

La aplicación usa un puente nativo Android propio basado en `HttpURLConnection`, siguiendo el mecanismo del APK 0.14 compartido.

El workflow **EcoCompra Android build** compila la rama `feature/android-app` y genera el artefacto `ecocompra-android-debug`.

## 2. Comprobar que no se usa un catálogo local para buscar

En Android:
- La pantalla comercial inicia sin productos precargados.
- Cada consulta solicita datos a los catálogos en línea.
- Los favoritos e historial no se usan como resultados de búsqueda.
- Si una tienda no responde, la app debe indicarlo sin mostrar precios antiguos.

## 3. Pruebas comerciales

Probar:
- POCO X8 Pro Max.
- Audífonos JBL.
- Laptop Lenovo.
- Un producto cotidiano de bajo costo.

Comprobar que cada búsqueda consulte Promart, plazaVea, Oechsle, Coolbox, Metro, Wong y Mercado Libre cuando la fuente lo permita. Verificar hora de consulta, moneda, variante, stock y envío.

## 4. Pruebas de información general

En la búsqueda de fichas públicas, probar un GTIN válido y un modelo conocido. Comprobar la consulta a Wikidata y las bases Open Facts, sin presentar una ficha que no corresponda al producto exacto.

## 5. Prueba de ECOAI

Preguntar:
- "¿Dónde puedo comprar el POCO X8 Pro Max?"
- "Recomiéndame un celular hasta S/ 1500".
- "Compara estos modelos".
- "¿Qué evidencia necesito para EcoScore?"
- "¿Cómo verifico una ISO 14001?"

ECOAI debe lanzar la búsqueda en línea cuando la pregunta sea de compra y explicar los límites de las fuentes cuando no haya datos.

## 6. Límites técnicos

El puente nativo evita CORS, pero no elimina las restricciones de cada comercio. Una tienda puede exigir sesión, token, cookies, CAPTCHA, bloquear tráfico automatizado o cambiar su API. En esos casos, EcoCompra debe reportar que no obtuvo datos y abrir la búsqueda oficial, sin inventar precios.

No se puede garantizar recopilar precios de cualquier página de internet sin API pública o sin que el comercio permita la consulta directa. El objetivo es integrar cada fuente que exponga datos públicos accesibles desde el teléfono.

## 7. Después de la prueba física

Corregir errores en el mismo proyecto, volver a ejecutar CI y generar otro APK. No reconstruir EcoCompra desde cero ni añadir un backend como requisito.
