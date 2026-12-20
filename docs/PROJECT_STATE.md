# Estado del proyecto EcoCompra

**Fecha de corte:** 20 de diciembre de 2026  
**Rama de trabajo:** `feature/android-app`  
**Rama de base:** `feature/ecoai-prototype`  
**Rama principal:** `main` (sin modificar)  
**Versión de trabajo:** 0.20.0

## Decisión de arquitectura

- [x] Se descartó que la aplicación dependa de una base de datos central para buscar productos.
- [x] Favoritos, historial personal y preferencias permanecen localmente en el dispositivo.
- [x] Las ofertas se consultan en tiempo real desde las fuentes externas disponibles.
- [x] Se eliminó la dependencia obligatoria de D1 de EcoVision y ECOAI.
- [x] Ningún endpoint de búsqueda requiere `ECOCOMPRA_DB` ni migraciones.

## Búsqueda comercial y web

- [x] Se restauró `GET /api/search-stores` para consultar en paralelo Promart, plazaVea, Oechsle, Coolbox y Metro.
- [x] Se añadió CORS restringido para Capacitor Android.
- [x] La aplicación web y Android llaman al mismo proxy server-side; no dependen del CORS de cada tienda.
- [x] Se restauró `GET /api/search-web` con Brave Search para ampliar la búsqueda a tiendas y marketplaces.
- [x] Se integró un panel de resultados web junto a las ofertas de las tiendas.
- [x] Los resultados web solo muestran precio cuando la moneda PEN aparece explícitamente en datos estructurados.
- [x] Si Brave no está configurado, la búsqueda directa de tiendas sigue disponible y se muestran enlaces comerciales.
- [x] Se añadió `GET /api/status` para revisar qué servicios están habilitados.

## ECOAI

- [x] Se creó `POST /api/ecoai` con Responses API.
- [x] Se añadieron herramientas reales `search_retail_stores` y `search_web_products`, además de abrir búsqueda, comparador y escáner.
- [x] Se mantienen herramientas para checklist ambiental, evidencia ISO y costo total.
- [x] El agente puede consultar las APIs de búsqueda desde el servidor y devolver resultados a la conversación.
- [x] No requiere D1 ni almacena el historial de conversaciones.
- [ ] Configurar `OPENAI_API_KEY` y `ECOAI_ENABLED=true` en Cloudflare Pages.
- [ ] Probar conversaciones reales y verificar latencia y costo.

## EcoVision

- [x] Se mantiene `POST /api/recognize-product` y el flujo de fotografía existente.
- [x] Se eliminó la dependencia de D1.
- [x] Se mantiene validación de formato, tamaño, origen y salida del modelo.
- [ ] Configurar `OPENAI_API_KEY` y `PHOTO_AI_ENABLED=true` en Cloudflare Pages.
- [ ] Probar fotografías reales desde un teléfono Android.

## Aplicación Android

- [x] Se creó `android-app/` como paquete Capacitor separado.
- [x] Reutiliza la aplicación existente de la raíz; no crea una interfaz alternativa ni reemplaza la PWA.
- [x] Se añadió puente nativo para cámara y galería.
- [x] Se generó el APK debug 0.20.0 de 8.1 MB en GitHub Actions (artefacto ID `17391366175`, SHA-256 `6ab25fa02c57765d28e5114d9ed32745166f8e2e873bca866929e59d1d071c7c`).
- [ ] Instalar y probar cámara, galería, navegación, búsqueda y comparador en un teléfono físico.
- [ ] Ajustar icono, splash y firma release antes de publicar.

## Validación automatizada

- [x] GitHub Actions [50687969076](https://github.com/alexcc573-eng/EcoCompra/actions/runs/50687969076): validación del sitio y pruebas de EcoVision, ECOAI, tiendas, búsqueda web y estado de servicios, todas aprobadas.
- [x] Compilación APK de la versión 0.20.0: workflow [50687886973](https://github.com/alexcc573-eng/EcoCompra/actions/runs/50687886973) finalizado correctamente; artefacto `17391366175` disponible.
- [ ] Pruebas de instalación y uso en teléfono Android físico.

## Configuración externa pendiente

Para activar todas las funciones inteligentes y búsqueda ampliada:
- `OPENAI_API_KEY` como Secret.
- `BRAVE_SEARCH_API_KEY` como Secret.
- `ECOAI_ENABLED=true`.
- `PHOTO_AI_ENABLED=true`.
- `WEB_SEARCH_ENABLED=true`.
- `APP_ALLOWED_ORIGINS=https://appassets.androidplatform.net`.

No se requiere binding D1, base de datos ni migración SQL. Las búsquedas de los cinco catálogos VTEX no necesitan clave Brave.

## Límites conocidos

- La búsqueda en tiendas depende de la disponibilidad y las cuotas de sus catálogos públicos.
- La búsqueda web ampliada requiere una clave y cuota de Brave Search.
- ECOAI y EcoVision requieren una clave de OpenAI y tienen costo de API independiente de ChatGPT Plus.
- Envío, stock final, garantía e impuestos deben confirmarse en la tienda.
- EcoScore no debe inventar un puntaje cuando falta evidencia; la revisión ISO no certifica marcas automáticamente.
- La compilación APK no equivale a una prueba en un teléfono físico.
