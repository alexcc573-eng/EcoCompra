# Próximos pasos

## 1. Validación en teléfono físico

El primer APK debug ya fue compilado correctamente en GitHub Actions y está disponible en la ejecución [50685042020](https://github.com/alexcc573-eng/EcoCompra/actions/runs/50685042020).

Pruebas pendientes:
1. Instalar el APK en un teléfono Android.
2. Abrir EcoCompra y revisar navegación.
3. Probar cámara y galería.
4. Confirmar que las fotografías llegan al flujo EcoVision existente.
5. Revisar búsqueda, comparador, guardados, enlaces y rendimiento.
6. Anotar cualquier error visible para corregirlo sobre esta misma rama.

## 2. Activar EcoVision y ECOAI en Cloudflare

1. Confirmar que Cloudflare Pages despliega la rama `feature/android-app` o una rama de integración revisada.
2. Verificar el binding D1 `ECOCOMPRA_DB` y aplicar `migrations/0001_ai_usage.sql` a la base remota.
3. Configurar `OPENAI_API_KEY` como Secret; nunca en Android, HTML o Git.
4. Configurar `APP_ALLOWED_ORIGINS=https://appassets.androidplatform.net`.
5. Configurar `PHOTO_AI_ENABLED=true`, `ECOAI_ENABLED=true` y límites iniciales solo después de verificar la base y el secreto.
6. Probar `/api/recognize-product` y `/api/ecoai` desde la aplicación Android instalada.
7. Revisar registros D1, errores, tokens y costo real antes de abrir el servicio a más usuarios.

## 3. ECOAI — conexión con datos reales

1. Probar conversaciones reales en español peruano y preguntas de compra de distintas categorías.
2. Verificar que el agente abra el buscador, comparador y escáner correctos.
3. Evaluar precisión, latencia y costo por consulta con `gpt-6-luna`.
4. Conectar el agente con resultados reales del buscador y fichas de producto verificables.
5. Añadir conectores de tiendas autorizados cuando existan APIs o feeds disponibles.
6. Considerar búsqueda web externa solo después de estimar y autorizar su costo.

## 4. Preparar publicación

1. Ajustar icono y splash screen.
2. Definir identificador y versión de publicación.
3. Configurar firma segura de release fuera del repositorio.
4. Generar AAB firmado.
5. Probar instalación, actualización y permisos antes de distribuir.

## Mantener la aplicación existente

- No reconstruir el HTML monolítico de golpe.
- La app Android copia el `index.html` y los recursos de la raíz; la PWA continúa siendo la fuente común de interfaz y lógica.
- Después de cambios en la app principal, ejecutar `npm run sync:android` dentro de `android-app`.
- No modificar `main` sin revisión explícita.
