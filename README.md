# EcoCompra

Aplicación web progresiva para consultar catálogos comerciales en línea, comparar ofertas actuales y revisar evidencia de producto e impacto ambiental.

## Búsqueda comercial en vivo
Cada búsqueda consulta en ese momento Promart, plazaVea, Oechsle, Coolbox, Metro y Wong mediante sus catálogos públicos, y Mercado Libre Perú mediante su API pública. La búsqueda web ampliada usa Brave Search cuando se configura `BRAVE_SEARCH_API_KEY`.

Las ofertas no se leen de una base de datos de EcoCompra: se reciben en memoria, se ordenan por precio en soles y se acompañan de la hora de consulta. Favoritos, historial y referencias locales no se presentan como ofertas actuales.

## Arquitectura web
El navegador llama a Cloudflare Pages Functions en el mismo dominio. Estas funciones consultan APIs públicas de comercios para evitar CORS. Es una capa serverless, no un servidor dedicado ni una base de datos de productos; no conserva las ofertas consultadas.

- `GET /api/search-stores`: seis catálogos VTEX, sin clave y sin D1.
- `GET /api/search-marketplace`: Mercado Libre, sin clave y sin D1.
- `GET /api/search-web`: descubrimiento web con Brave, requiere clave privada.
- `POST /api/ecoai`: agente inteligente, requiere `OPENAI_API_KEY` y `ECOAI_ENABLED=true`.
- `POST /api/recognize-product`: reconocimiento fotográfico, requiere `OPENAI_API_KEY` y `PHOTO_AI_ENABLED=true`.
- `GET /api/status`: diagnóstico de servicios.

Las respuestas comerciales usan `Cache-Control: no-store`. El service worker nunca almacena respuestas `/api/`.

## Ejecutar y validar
```bash
npm run validate
npm test
npm run smoke:live
```

El smoke test consulta fuentes públicas reales desde el runner de CI. Las tiendas pueden bloquear tráfico automatizado o cambiar sus APIs; cuando una fuente no responde, EcoCompra lo informa y no inventa ofertas.

## Publicación en Cloudflare Pages
El directorio de publicación es la raíz del repositorio e incluye `index.html` y `functions/`. El workflow de GitHub Actions requiere `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` y `CLOUDFLARE_PAGES_PROJECT`. Las búsquedas de tiendas y Mercado Libre no requieren claves ni D1; IA y reconocimiento necesitan sus secretos de proveedor.

Consulta `docs/API_SETUP.md`. No publiques claves API en HTML, JavaScript público ni commits.

## Licencia
MIT. Consulta `LICENSE`.
