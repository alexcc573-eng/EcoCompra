# Próximos pasos de EcoCompra

## 1. Publicar los endpoints de búsqueda y probarlos

1. Confirmar que Cloudflare Pages despliega la rama `feature/android-app` o la rama de integración aprobada.
2. Probar `GET /api/search-stores?q=POCO%20X8` y verificar respuestas parciales de las tiendas.
3. Configurar `BRAVE_SEARCH_API_KEY` como Secret y `WEB_SEARCH_ENABLED=true`.
4. Probar `GET /api/search-web?q=POCO%20X8`.
5. Comprobar `GET /api/status`.

La búsqueda directa de Promart, plazaVea, Oechsle, Coolbox y Metro no necesita base de datos ni clave de búsqueda web.

## 2. Activar las funciones de IA sin D1

1. Configurar `OPENAI_API_KEY` como Secret.
2. Configurar `ECOAI_ENABLED=true` y `PHOTO_AI_ENABLED=true`.
3. Configurar `APP_ALLOWED_ORIGINS=https://appassets.androidplatform.net`.
4. No crear `ECOCOMPRA_DB`, no ejecutar migraciones y no conectar D1.
5. Establecer límites de gasto en las cuentas de OpenAI y Brave.
6. Si se necesita control adicional de solicitudes, configurar los bindings opcionales `STORE_SEARCH_LIMITER`, `ECOAI_LIMITER`, `PHOTO_AI_LIMITER` y `WEB_SEARCH_LIMITER` de Cloudflare Rate Limiting.

## 3. Prueba física en Android

El APK debug anterior está disponible en [GitHub Actions 50685042020](https://github.com/alexcc573-eng/EcoCompra/actions/runs/50685042020), pero corresponde a una compilación anterior a la restauración de la búsqueda web y la corrección del proxy de tiendas. Generar y descargar una nueva compilación después de que CI apruebe esta rama.

Probar:
1. Instalar el APK actualizado.
2. Abrir EcoCompra y navegar por sus secciones.
3. Buscar un producto y comprobar las cinco tiendas conectadas.
4. Comprobar la sección de resultados web ampliados.
5. Probar cámara y galería.
6. Probar ECOAI y comprobar que consulte tiendas y web.
7. Abrir comparador, guardar productos y comprobar que se conserven localmente.

## 4. Mejoras funcionales posteriores

1. Añadir conectores de tiendas adicionales mediante APIs oficiales o feeds autorizados.
2. Incorporar destino/distrito para calcular envío cuando la tienda permita consultarlo.
3. Conectar ECOAI con fichas y resultados completos para comparar variantes equivalentes.
4. Mejorar la evaluación EcoScore con evidencia y cobertura por categoría.
5. Ampliar la revisión ISO con registros de certificadores y enlaces verificables.
6. Añadir historial de precios solo si se define una fuente autorizada y un mecanismo de almacenamiento aprobado.

## 5. Preparar publicación

1. Ajustar icono y splash screen.
2. Definir versión y paquete final.
3. Configurar firma segura de release fuera del repositorio.
4. Generar AAB firmado.
5. Probar instalación, actualización y permisos antes de distribuir.

## Mantener la arquitectura elegida

- No reconstruir la aplicación existente desde cero.
- No añadir una base de datos central como requisito para buscar productos.
- La aplicación web y Android comparten la misma interfaz y lógica.
- Después de cambiar la aplicación principal, sincronizar Android desde `android-app`.
- No modificar `main` sin revisión explícita.
