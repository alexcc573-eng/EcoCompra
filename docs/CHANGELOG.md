# Changelog

## 2026-12-20 — Búsqueda web y tiendas sin base de datos (v0.20.0)

- Se restauró `GET /api/search-stores` para consultar en paralelo los catálogos públicos de Promart, plazaVea, Oechsle, Coolbox y Metro.
- Se corrigió el flujo Android: web y app usan el mismo proxy server-side de tiendas, sin depender del CORS de cada retailer.
- Se restauró `GET /api/search-web` con Brave Search para descubrir publicaciones y fichas de producto en internet.
- Se incorporó un panel de resultados web junto a las ofertas de las tiendas.
- ECOAI ahora puede ejecutar búsquedas reales en tiendas y en la web mediante herramientas, además de abrir las pantallas de búsqueda, comparación y escáner.
- Se eliminó D1 como requisito de ECOAI y EcoVision; los endpoints devuelven consumo estimado sin persistirlo.
- Se añadió `GET /api/status` y pruebas de búsqueda de tiendas, búsqueda web, CORS Android y llamadas de herramientas.
- Se mantiene almacenamiento local para favoritos y preferencias; no se añade una base de datos central.

## 2026-12-20 — EcoCompra Android y ECOAI (v0.19.0)

- Se creó `android-app/` como una aplicación Android separada basada en Capacitor.
- El empaquetado reutiliza la aplicación web existente de la raíz.
- Se añadió acceso nativo a cámara y galería con Capacitor Camera, reutilizando el flujo EcoVision.
- Se creó el endpoint ECOAI con Responses API y herramientas internas.
- La versión inicial usaba registro de uso D1; esa dependencia se retiró en v0.20.0 a favor de una arquitectura sin base de datos obligatoria.
- Se añadió CORS restringido para el origen de Capacitor Android y un workflow para compilar APK debug.

## 2026-12-20 — EcoVision: reconocimiento mediante fotografía

- Se incorporó el endpoint server-side `POST /api/recognize-product` con Cloudflare Pages Functions.
- Se conectó Responses API para analizar imágenes y devolver marca, modelo, categoría, texto visible y búsqueda sugerida.
- Se integró el reconocimiento visual en la pantalla Escanear y el acceso rápido de fotografía.
- Se añadió compresión de imagen en el navegador, vista previa, resultado editable y acción para buscar coincidencias.
- Se mantuvo la lectura local de códigos de barras como pista complementaria.
- Se eliminaron los requisitos D1 del endpoint en la actualización v0.20.0.

## 2026-12-20 — Fase 0 y Fase 1 inicial

- Se creó la rama `feature/ecoai-prototype` desde `main`.
- Se auditó la estructura y los archivos principales de la aplicación v0.16.
- Se añadió la landing pública independiente en `web/`.
- Se conectó la landing con la aplicación existente sin reemplazar la PWA.
- Se añadieron validaciones para el sitio público y un workflow de GitHub Actions.
