# Próximos pasos

## Android — validar el primer APK

1. Revisar el resultado del workflow `EcoCompra Android build` en GitHub Actions.
2. Si el workflow genera el APK, instalarlo en un Android físico y comprobar cámara, galería, búsqueda, comparador, guardados y navegación.
3. En Windows, desde VS Code ejecutar `cd android-app`, `npm install`, `npm run setup:android` y `npm run open:android`.
4. Generar APK local con `npm run build:apk` y revisar `android/app/build/outputs/apk/debug/app-debug.apk`.
5. Ajustar icono, splash, firma y versión antes de cualquier publicación.

## Activar EcoVision y ECOAI en Cloudflare

1. Confirmar que Cloudflare Pages despliega la rama `feature/android-app` o una rama de integración revisada.
2. Verificar el binding D1 `ECOCOMPRA_DB` y aplicar `migrations/0001_ai_usage.sql` a la base remota.
3. Configurar `OPENAI_API_KEY` como Secret; nunca en Android, HTML o Git.
4. Configurar `APP_ALLOWED_ORIGINS=https://appassets.androidplatform.net`.
5. Configurar `PHOTO_AI_ENABLED=true`, `ECOAI_ENABLED=true` y límites iniciales.
6. Probar `/api/recognize-product` y `/api/ecoai` desde la aplicación Android instalada.
7. Revisar registros D1, errores, tokens y costo real antes de abrir el servicio a más usuarios.

## ECOAI — siguientes mejoras

1. Probar conversaciones reales en español peruano y preguntas de compra de distintas categorías.
2. Verificar que el agente abra el buscador, comparador y escáner correctos.
3. Evaluar precisión, latencia y costo por consulta con el modelo `gpt-6-luna`.
4. Añadir conectores de tiendas autorizados cuando existan APIs o feeds disponibles.
5. Considerar búsqueda web externa solo después de estimar y autorizar su costo.
6. Conectar ECOAI con resultados reales del buscador y con fichas de producto verificables.

## Mantener la aplicación existente

- No reconstruir el HTML monolítico de golpe.
- La app Android copia el `index.html` y los recursos de la raíz; la PWA continúa siendo la fuente común de interfaz y lógica.
- Después de cambios en la app principal, ejecutar `npm run sync:android` dentro de `android-app`.
- No modificar `main` sin revisión explícita.
