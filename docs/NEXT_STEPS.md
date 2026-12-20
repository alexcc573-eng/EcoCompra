# Próximos pasos

## Bloqueantes inmediatos

1. Confirmar que GitHub Actions ejecuta `npm run validate` en `feature/ecoai-prototype`.
2. Verificar que Cloudflare Pages esté conectado al repositorio o decidir un procedimiento de despliegue manual.
3. Publicar la carpeta del repositorio con `web/` y la PWA raíz preservada.
4. Probar `/web/` y `/` en escritorio y móvil.
5. Confirmar que el manifiesto y el service worker permiten instalar la PWA.
6. Confirmar que la caché anterior se actualiza y no sirve HTML obsoleto.

## Fase 1 — Criterios de aceptación

- La landing pública carga sin errores de recursos.
- Los enlaces de “Abrir aplicación” conducen a la PWA.
- La PWA conserva sus vistas y lógica existentes.
- El enlace “Sitio oficial” aparece en el pie de la aplicación.
- Navegación móvil accesible por teclado.
- Diseño usable en anchuras de 360 px, 768 px y escritorio.
- El contenido no afirma que ECOAI, EcoVision, alertas o verificación ISO estén ya disponibles.
- No aparecen precios ni puntuaciones ficticias.

## Fase 2

1. Inventariar componentes y funciones del HTML monolítico.
2. Diseñar una estructura modular sin reescritura de golpe.
3. Prototipar las cinco secciones: Inicio, Guardados, Escanear, ECOAI y Perfil.
4. Diseñar ficha universal de producto.
5. Crear pruebas de regresión antes de mover lógica.

## Infraestructura posterior

1. Confirmar el estado real del proyecto Cloudflare Pages y D1.
2. Versionar el esquema y las migraciones de base de datos.
3. Diseñar endpoints Workers con validación y autorización.
4. Implementar primero fuentes de datos legales y verificables.
5. Añadir autenticación y controles de privacidad antes de guardar datos personales en servidor.