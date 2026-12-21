# Informe de pruebas

**Fecha:** 20 de diciembre de 2026  
**Rama:** `feature/ecoai-prototype`  
**Versión:** 0.18.0

## Validación automatizada

Última ejecución verificada de GitHub Actions: **50682904461**.  
Estado: **success**.

- `npm run validate`: correcto.
  - Sintaxis del JavaScript inline de la aplicación principal.
  - Validación de la landing, metadatos, enlaces locales, CSS y JavaScript.
- `npm run test:photo`: correcto.
  - 6 pruebas automatizadas del endpoint EcoVision.

## Casos cubiertos por las pruebas de EcoVision

1. El endpoint permanece desactivado si no se activa explícitamente en el servidor.
2. Rechaza cuerpos de solicitud que superan el límite.
3. Rechaza formatos de imagen no permitidos.
4. Rechaza solicitudes desde un origen distinto.
5. Reconoce un producto en una respuesta simulada del proveedor, normaliza los campos y registra tokens/coste estimado.
6. Devuelve un error controlado cuando falta el binding D1.

Las pruebas del proveedor usan una respuesta simulada. No representan una llamada real facturada a OpenAI ni prueban la precisión con fotografías del mundo real.

## Pruebas pendientes antes de producción

- Configurar y verificar el binding D1 `ECOCOMPRA_DB`.
- Aplicar la migración en la base remota.
- Configurar `OPENAI_API_KEY` como secreto y habilitar EcoVision en Pages.
- Confirmar que Cloudflare Pages despliega la ruta `/api/recognize-product`.
- Probar fotografías reales de celulares, ropa, calzado, alimentos y electrodomésticos.
- Comprobar la búsqueda posterior y la corrección manual del nombre.
- Revisar consumo real, límites, logs y política de datos del proveedor.
- Revisar la interfaz en móvil y escritorio y comprobar errores de consola.

## Alcance de la validación

La aprobación de GitHub Actions confirma las comprobaciones automatizadas del repositorio. No demuestra que el servicio esté desplegado en Cloudflare ni que el secreto, D1 o el proveedor de IA estén configurados. No se declara producción activa hasta completar esas comprobaciones.


## 2026-12-21 — Búsqueda web DuckDuckGo

Se incorporaron pruebas automatizadas para:
- Priorizar Brave solo cuando está configurado y conserva la regla de precios explícitos en PEN.
- Consultar DuckDuckGo HTML sin clave cuando Brave no está configurado.
- Usar DuckDuckGo Lite si HTML presenta un reto anti-bot.
- Usar Bing cuando los dos endpoints de DuckDuckGo no devuelven resultados.
- Devolver un estado vacío transparente si ambos endpoints limitan la consulta.
- Validar CORS, consulta inválida y rate limiting.

Las pruebas con respuestas simuladas verifican el parser y los estados. No garantizan que DuckDuckGo permita todas las consultas en producción; el endpoint público debe comprobarse después del despliegue.


## Diagnóstico Cloudflare — redirecciones de fetch

La comprobación real del preview reveló que los seis catálogos devolvían `NETWORK_ERROR` desde Pages Functions, aunque respondían desde el runner de CI. La causa era `redirect: "error"`: con la compatibilidad vigente esa modalidad rechaza la solicitud antes de llegar al servidor remoto. Se cambió a `redirect: "follow"` en los cuatro módulos que realizan consultas salientes y se actualizaron las pruebas unitarias.


## Resultado de integración en Cloudflare Pages Preview — 2026-12-21

La prueba real ejecutada después del despliegue confirmó:
- `GET /api/status`: búsqueda web marcada como activa.
- `GET /api/search-stores?q=audifonos`: 8 fichas en cada uno de los seis catálogos (48 fichas brutas).
- `GET /api/search-web?q=audifonos`: 10 resultados de DuckDuckGo, con título, dominio, descripción y enlace; sin precios inventados.
- Resultado del workflow de despliegue y smoke test: éxito.
- Validación automatizada: 39 aprobadas, 0 fallidas.


## 2026-12-21 — Ampliación de cobertura de búsqueda y prueba de preview

### Cambios cubiertos por pruebas automatizadas
- Expansión de consultas de tiendas a términos concisos y sinónimos.
- Hasta 24 resultados por página de catálogo y combinación deduplicada de variantes.
- Agregación parcial de DuckDuckGo y Bing; Brave opcional.
- Hasta 24 resultados web con proveedor de origen.
- Coincidencia parcial de marca/características y coincidencia obligatoria de tokens numéricos del modelo.
- Exclusión de accesorios cuando se busca un dispositivo exacto.
- Conservación de fichas de producto sin precio publicado, sin presentarlas como ofertas.

### Resultado
- GitHub Actions: **47 pruebas aprobadas, 0 fallidas**.
- Preview Cloudflare Pages: despliegue y smoke test aprobados.
- Consulta real `audifonos`: 121 fichas brutas de catálogos (Promart 24, plazaVea 24, Oechsle 24, Coolbox 24, Metro 13 y Wong 12).
- Descubrimiento web: 20 resultados agregados para la misma consulta.
- Se comprobó que los resultados web sin precio no inventan importes.

### Alcance
La prueba valida una consulta real representativa y los contratos de los endpoints; no demuestra cobertura total del inventario de todas las tiendas. Los buscadores pueden limitar consultas y no indexan todas las publicaciones. Se requiere revisión manual con los productos concretos que el usuario no encuentra.


## 2026-12-21 — Búsqueda por modelo y enriquecimiento de páginas comerciales

### Pruebas automatizadas añadidas
- Variantes de búsqueda para POCO X8 Pro Max: marca + código y modelo sin marca.
- Coincidencia de números y modificadores Pro/Max/Ultra para evitar mezclar modelos.
- Búsqueda de categorías adicionales como monitores y periféricos.
- Extracción de marca, modelo, imagen y precio PEN desde JSON-LD/Open Graph de una página comercial.
- Conservación del título original cuando el comercio no expone metadatos legibles.
- Integración de productos web enriquecidos en la cuadrícula principal y prioridad de relevancia sobre el precio.

### Validación
- GitHub Actions: **53 pruebas aprobadas, 0 fallidas** en la última validación completa consultada.
- Preview: los seis catálogos devolvieron 121 fichas brutas para «audifonos».
- Los proveedores de búsqueda pueden bloquear temporalmente las consultas; la respuesta se mantiene sin inventar productos ni precios.
- El test de POCO utiliza una ficha Falabella simulada para validar el parser. La disponibilidad real del resultado POCO debe confirmarse con la búsqueda web del preview cuando los proveedores no estén limitando las consultas.

### Limitaciones
Los datos estructurados pueden faltar o estar desactualizados. Solo se muestra un precio web con moneda PEN explícita; disponibilidad, vendedor final, envío y vigencia deben verificarse en el comercio.


## 2026-12-21 — Filtro de modelos exactos e integración de fichas sin metadatos

### Cobertura automatizada
- Consultas dirigidas por dominio para Xiaomi, Falabella, Mercado Libre, Ripley y Hiraoka.
- Coincidencia de modelo por título o URL, con validación de números y modificadores.
- Integración de fichas exactas de comercios en la cuadrícula aunque no publiquen JSON-LD/precio.
- Extracción de precio visible en soles y vendedor cuando están publicados en la página.
- Filtro de páginas irrelevantes para modelos exactos y soporte de sinónimos de categorías.

### Resultado
- GitHub Actions: **55 pruebas aprobadas, 0 fallidas**.
- Preview de catálogos: 121 fichas brutas para «audifonos» en seis tiendas.
- Descubrimiento web de POCO: una ejecución obtuvo 7 coincidencias exactas; otra ejecución posterior fue limitada temporalmente por los buscadores y devolvió cero. El smoke test permite esta variación y no inventa resultados/precios.

### Limitación
La cobertura externa depende de la indexación, las páginas públicas y los límites de los buscadores. El precio solo se acepta desde datos estructurados, metadatos o texto visible de una página de comercio consultada.


### Última verificación de preview — POCO X8 Pro Max
- Búsqueda web: 6 coincidencias exactas, distribuidas entre Xiaomi, Ripley, Falabella y Mercado Libre.
- Una página de producto devolvió metadatos suficientes para enriquecer su ficha.
- Ninguna de las páginas consultadas expuso un precio PEN extraíble en esa ejecución; EcoCompra no inventó importes.
- Se comprobó que el endpoint puede responder con cero resultados si los buscadores limitan temporalmente la consulta.
