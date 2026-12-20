# EcoCompra

EcoCompra es una plataforma para explorar productos, comparar alternativas, revisar ofertas y evaluar evidencia de precio, calidad e impacto ambiental.

## Aplicación web y Android

La aplicación principal se conserva en `index.html`, con su PWA, recursos y lógica actuales. La rama `feature/android-app` la empaqueta en Android mediante Capacitor y añade el acceso nativo a cámara y galería.

Consulta `android-app/README.md` para preparar Android Studio y compilar el APK.

## Búsqueda en tiendas e internet

- `GET /api/search-stores`: consulta en directo los catálogos públicos de Promart, plazaVea, Oechsle, Coolbox y Metro.
- `GET /api/search-web`: amplía la búsqueda a páginas comerciales y marketplaces mediante Brave Search.
- La aplicación muestra enlaces a otros comercios, incluidos Mercado Libre, Falabella, Ripley, Sodimac, Tottus, Hiraoka, Amazon, eBay, AliExpress y Temu.
- Las búsquedas no requieren una base de datos propia. Se consultan las fuentes al momento de buscar.

La búsqueda web ampliada requiere configurar `BRAVE_SEARCH_API_KEY`; las cinco tiendas conectadas no requieren esa clave.

## ECOAI y EcoVision

- ECOAI usa herramientas reales para consultar tiendas y web, abrir el comparador y escáner, orientar la evaluación ambiental/ISO y calcular costos.
- EcoVision reconoce productos por fotografía y permite corregir el resultado antes de buscar.
- Ambos servicios usan una clave privada de OpenAI configurada en Cloudflare Pages.
- Las claves no se incluyen en el cliente ni en el APK.

## Sin base de datos central obligatoria

- No se requiere Cloudflare D1, `ECOCOMPRA_DB` ni migraciones.
- Favoritos, historial personal y preferencias se guardan en el dispositivo.
- Las ofertas se obtienen de las fuentes externas en el momento de la consulta.
- Los resultados de búsqueda web pueden contener precios indexados y deben confirmarse en la tienda.

## Estructura principal

- `index.html`: aplicación web/PWA.
- `manifest.webmanifest` y `sw.js`: soporte PWA.
- `assets/`: recursos.
- `functions/api/search-stores.js`: proxy de catálogos comerciales.
- `functions/api/search-web.js`: búsqueda web ampliada.
- `functions/api/ecoai.js`: agente ECOAI.
- `functions/api/recognize-product.js`: EcoVision.
- `functions/api/status.js`: estado de servicios.
- `android-app/`: Capacitor y puente nativo.
- `web/`: landing pública.
- `docs/`: arquitectura, configuración y hoja de ruta.

## Validación

Desde la raíz:

```bash
npm run validate
npm test
```

Para Android, sigue `android-app/README.md`.

## Consideraciones

Las consultas dependen de las APIs públicas, cuotas y disponibilidad de cada fuente. Envío, stock final, garantía e impuestos se confirman en la tienda. Las certificaciones ISO y las declaraciones ambientales solo deben presentarse como verificadas cuando exista evidencia trazable y vigente.

## Licencia

MIT. Consulta `LICENSE`.
