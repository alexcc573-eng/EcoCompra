# EcoCompra

Aplicación web progresiva para explorar productos, comparar alternativas, revisar ofertas y evaluar evidencia de precio, calidad e impacto ambiental.

## Versión base

La interfaz y lógica de esta entrega proceden del archivo recuperado `EcoCompra-Web-v0.16.html` (7 de diciembre de 2026), conservado como `index.html`. Se añade estructura de proyecto y soporte PWA. Los datos de ofertas, disponibilidad, certificaciones e impacto deben interpretarse según la evidencia y las fuentes que la aplicación pueda consultar; no se deben presentar estimaciones como certificaciones verificadas.

## Ejecutar localmente

No requiere compilación. Sirve esta carpeta con cualquier servidor estático, por ejemplo:

```bash
npx serve .
```

Abre la URL local que indique el servidor. Para probar la PWA, usa localhost o HTTPS.

## Estructura

- `index.html`: aplicación principal.
- `manifest.webmanifest`: metadatos PWA.
- `sw.js`: caché básica de recursos.
- `assets/icon.svg`: icono vectorial.
- `docs/PRODUCT-ROADMAP.md`: hoja de ruta.
- `scripts/validate.mjs`: comprobación básica de sintaxis.

## Búsqueda fuera del catálogo

EcoCompra consulta cinco catálogos de tiendas en tiempo real y puede añadir descubrimiento web con Brave Search cuando se configura su clave en Cloudflare. También ofrece accesos de búsqueda a Mercado Libre, Falabella, Ripley, Sodimac, Tottus, Hiraoka, Amazon, eBay, AliExpress y Temu. Los resultados externos pueden no incluir precio estructurado y deben verificarse en la página original.

## Consideraciones

Las consultas a tiendas y fuentes externas dependen de la disponibilidad, políticas, límites y cambios de sus APIs. No se incluyen claves privadas ni se garantiza que cada tienda exponga un catálogo consultable directamente desde el navegador. Las certificaciones ISO y otras declaraciones ambientales deben mostrarse como verificadas solo cuando exista documentación trazable del fabricante o certificador.

## Publicación de vista previa

El workflow de Cloudflare Pages puede publicar la rama `feature/ecoai-prototype` como preview cuando existan los secretos `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` y `CLOUDFLARE_PAGES_PROJECT` en GitHub Actions. Consulta `docs/API_SETUP.md` para configurar los servicios y bindings de EcoVision y la búsqueda web.

## Validación

```bash
npm run validate
```

## Licencia

MIT. Consulta `LICENSE`.
