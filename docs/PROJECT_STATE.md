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
- El backend general, autenticación y sincronización de cuentas siguen pendientes. La búsqueda tiene cinco conectores de catálogo y un endpoint opcional de descubrimiento web; el segundo depende de una clave Brave y sus resultados no sustituyen cotizaciones verificadas de cada comercio.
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
- `sw.js`: caché PWA v0.18.

## Reglas de trabajo

- No modificar `main` sin una revisión explícita.
- No publicar claves API ni credenciales.
- No declarar despliegue exitoso sin consultar el estado real.
- No afirmar que las pruebas pasan hasta verificar el workflow.
- No inventar precios, certificaciones, datos ambientales ni resultados de búsqueda.


## Panel de certificaciones ISO (20-12-2026)

- [x] Añadido panel de evidencia ISO a la ficha detallada de productos del comparador.
- [x] Muestra fabricante/marca identificada y estado conservador cuando no existe certificado comprobado.
- [x] Explica que ISO 14001 certifica sistemas de gestión de organizaciones/sedes, no convierte automáticamente un producto en «certificado ISO».
- [x] Incluye referencias oficiales a ISO 14001, familia ISO 14000, certificación ISO e IAF CertSearch.
- [ ] Integrar una fuente/API autorizada para consultar certificados automáticamente y validar titular, sede, alcance, organismo acreditado y vigencia.
- [ ] Añadir soporte de EPD/Declaraciones Ambientales de Producto con identificador y verificación de programa.

La interfaz no afirma que el producto esté certificado si no hay evidencia trazable. El enlace a IAF CertSearch permite una comprobación manual por fabricante o número de certificado; no se ha conectado una API de ese registro.
