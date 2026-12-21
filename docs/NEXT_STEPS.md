# Próximos pasos

## Bloqueantes para activar EcoVision

1. Confirmar que GitHub Actions aprueba `npm run validate` y `npm run test:photo`.
2. Confirmar que Cloudflare Pages despliega la rama con la carpeta `functions/`.
3. Crear o verificar la base D1 `ecocompra-db` y su binding `ECOCOMPRA_DB`.
4. Aplicar `migrations/0001_ai_usage.sql` a la base remota.
5. Configurar `OPENAI_API_KEY` como Secret y los límites de uso en Cloudflare Pages.
6. Activar `PHOTO_AI_ENABLED=true` únicamente después de comprobar lo anterior.
7. Probar la función desde móvil y escritorio con productos de distintas categorías; revisar identificación, corrección manual, búsqueda y consumo registrado.

## EcoVision — siguientes mejoras después de activar

1. Probar fotografías reales de celulares, ropa, calzado, alimentos y electrodomésticos.
2. Medir precisión por categoría y calibrar la confianza mostrada; no presentar la confianza del modelo como una probabilidad estadística validada.
3. Añadir reconocimiento de variantes cuando la etiqueta o el modelo sean legibles.
4. Conectar la salida con el catálogo y con fuentes de productos por código de barras, sin inventar coincidencias.
5. Añadir una opción explícita para borrar la vista previa y limpiar la imagen temporal.
6. Revisar límites y costes reales antes de aumentar el tráfico.

## Fase 1 — Criterios de aceptación

- La landing pública carga sin errores de recursos.
- Los enlaces de “Abrir aplicación” conducen a la PWA.
- La PWA conserva sus vistas y lógica existentes.
- El enlace “Sitio oficial” aparece en el pie de la aplicación.
- Navegación móvil accesible por teclado.
- Diseño usable en anchuras de 360 px, 768 px y escritorio.
- El contenido no afirma que ECOAI, EcoVision, alertas o verificación ISO estén activos sin despliegue y pruebas.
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


## Búsqueda comercial — validación de paridad web/APK 0.23.0

1. Probar nombres genéricos y modelos exactos (por ejemplo, audífonos, celulares y electrodomésticos).
2. Confirmar que el buscador muestra primero ofertas directas de las tiendas conectadas y, por separado, resultados web de DuckDuckGo.
3. Confirmar que DuckDuckGo Lite y Bing se usan cuando DuckDuckGo HTML no devuelve resultados.
4. Comprobar que no se inventan precios, stock, envío ni certificaciones a partir de fragmentos web.
5. Verificar el endpoint desplegado en Cloudflare Pages antes de declarar la búsqueda en producción como operativa.
