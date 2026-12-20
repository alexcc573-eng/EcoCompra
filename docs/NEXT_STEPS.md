# Próximos pasos de EcoCompra 0.21.0

## 1. Generar y probar el APK

La versión 0.21.0 está preparada para compilarse en el workflow **EcoCompra Android build** de GitHub Actions, en la rama `feature/android-app`.

Cuando el workflow termine:
1. Abre la ejecución más reciente del workflow Android.
2. Descarga el artefacto `ecocompra-android-debug`.
3. Descomprime el ZIP.
4. Instala `app-debug.apk` en el teléfono Android.
5. Autoriza la instalación desde esa fuente si Android lo solicita.

## 2. Pruebas de búsqueda directa

Probar búsquedas como:
- POCO X8 Pro Max.
- Audífonos JBL.
- Laptop Lenovo.
- Un producto cotidiano de bajo costo.

Verificar:
- Que cada búsqueda vuelva a consultar las tiendas.
- Que los precios muestren su hora de observación.
- Que no aparezcan precios históricos del catálogo local como actuales.
- Que los resultados se ordenen por precio dentro de la misma variante.
- Que los precios en otra moneda no se presenten como soles.
- Que el envío desconocido se indique como pendiente.
- Que los enlaces a Falabella, Ripley, Sodimac, Hiraoka, AliExpress y Temu abran sus páginas oficiales.

## 3. Pruebas de ECOAI Local

Preguntar:
- "¿Dónde puedo comprar el POCO X8 Pro Max?"
- "Recomiéndame un celular hasta S/ 1500".
- "Compara estos modelos".
- "¿Qué significa EcoScore?"
- "¿Cómo verifico una ISO 14001?"

Comprobar que ECOAI:
- Lance búsquedas directas cuando se pregunta por un producto.
- Use precios recién consultados.
- No recomiende snapshots antiguos.
- No envíe la conversación a un servicio de IA remoto.
- No invente certificados ni puntuaciones ambientales.

## 4. Pruebas de fotografía

Probar:
- Caja con marca y modelo impresos.
- Etiqueta posterior de un equipo.
- Código de barras.
- Foto del producto sin texto.
- Imágenes con poca luz o texto pequeño.

Confirmar que OCR y etiquetado funcionen sin enviar la foto a un servidor. Corregir manualmente la identificación si no hay texto suficiente.

## 5. Límites conocidos

- Solo se muestran precios directos de comercios que permiten consultar sus catálogos o API públicas.
- Mercado Libre puede limitar el acceso a su API pública.
- AliExpress, Temu y otros comercios pueden requerir que el usuario abra la búsqueda oficial para confirmar precio y envío.
- El OCR y etiquetado local no son un modelo generativo capaz de reconocer cualquier producto con exactitud.
- ECOAI Local es un agente de reglas y herramientas, no un LLM completo.

## 6. Después de la prueba física

Corregir los fallos que se encuentren en el mismo proyecto, volver a ejecutar CI y generar otro APK. No reconstruir EcoCompra desde cero ni introducir una base de datos como requisito.
