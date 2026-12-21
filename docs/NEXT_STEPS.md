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


## Búsqueda comercial — siguiente validación de cobertura

1. Probar «POCO X8 Pro Max» desde móvil y escritorio; revisar tanto la cuadrícula principal como el panel de resultados web.
2. Probar modelos con variantes numéricas (por ejemplo, 256/512 GB, Pro/Max/Ultra) y confirmar que no se mezclen variantes diferentes.
3. Probar productos de distintas categorías: monitores, mouse, teclado, impresoras, cafeteras, ropa, calzado, alimentos y cuidado personal.
4. Comprobar que se muestran hasta 18 fichas al inicio y que «Mostrar más» carga las siguientes.
5. Revisar que los precios web solo aparezcan cuando la página consultada o el JSON-LD declara PEN; stock, vendedor y envío deben confirmarse en la tienda.
6. Si un producto sigue sin aparecer, registrar el texto exacto, el enlace de la tienda donde sí existe y si faltó en catálogos directos o en resultados web. Añadir adaptadores/sinónimos autorizados, no coincidencias inventadas.
7. La cobertura web depende de la indexación y de límites de DuckDuckGo/Bing/Brave; si un proveedor bloquea, se conservan los resultados directos y los accesos externos.
8. Mantener el cambio en preview hasta que el usuario revise los resultados; no fusionar en `main` ni modificar producción sin aprobación explícita.
