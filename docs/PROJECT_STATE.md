# Estado del proyecto EcoCompra

**Fecha de corte:** 20 de diciembre de 2026  
**Rama de trabajo actual:** `feature/android-app`  
**Rama de base:** `feature/ecoai-prototype`  
**Rama principal:** `main` (sin modificar)  
**Versión de trabajo:** 0.19.0

## Aplicación Android — nueva línea de trabajo

- [x] Se creó `android-app/` como paquete Capacitor separado.
- [x] El paquete utiliza la aplicación existente de la raíz como fuente; no crea una interfaz alternativa ni reemplaza el PWA.
- [x] El proceso de build copia `index.html`, `assets/`, manifiesto y service worker existentes.
- [x] Se configuró el origen Android `https://appassets.androidplatform.net`, compatible con la detección Android que ya existía en el código principal.
- [x] Se añadió puente nativo para cámara y galería con Capacitor Camera.
- [x] La fotografía se entrega al controlador `handleScanFile` existente para conservar compresión, código de barras, EcoVision y corrección manual.
- [x] Se añadieron instrucciones y scripts para generar, sincronizar, abrir y compilar el proyecto Android.
- [x] Se añadió workflow de CI para intentar generar un APK debug.
- [ ] Ejecutar el workflow Android y revisar el APK resultante.
- [ ] Instalar y probar en un teléfono Android real (cámara, galería, navegación, enlaces y rendimiento).
- [ ] Ajustar icono, splash screen, firma y paquete de publicación antes de distribuir en Play Store.

El directorio nativo `android/` lo genera Capacitor durante `npm run setup:android`; no se incluye como fuente versionada en esta primera entrega. El APK no se considera generado hasta que el workflow o el equipo local complete la compilación.

## ECOAI — agente inteligente

- [x] Se creó `POST /api/ecoai` con Responses API y modelo predeterminado `gpt-6-luna`.
- [x] Se añadieron herramientas internas: abrir búsqueda, comparador y escáner; lista de evaluación ambiental; revisión de evidencia ISO; cálculo de costo total.
- [x] Se añadió historial conversacional acotado y contexto opcional de presupuesto, ciudad y prioridad.
- [x] Se aplican validaciones, límites por IP anonimizada y límite global diario mediante D1.
- [x] Se registra consumo de tokens y costo estimado sin almacenar prompts completos.
- [x] El frontend de ECOAI intenta usar el endpoint y mantiene orientación local explícitamente identificada cuando el agente no está activo.
- [x] Se añadieron pruebas automatizadas para el endpoint.
- [ ] Configurar `ECOAI_ENABLED=true`, secreto OpenAI, binding D1 y límites en Cloudflare.
- [ ] Probar tool calling real, conversación, acciones del agente y costo de uso.
- [ ] Decidir si se habilita búsqueda web externa; no está activada en esta entrega.

## EcoVision — reconocimiento fotográfico existente

- [x] Endpoint `POST /api/recognize-product` y UI de fotografía ya estaban implementados en la rama base.
- [x] Se mantiene el análisis visual con Responses API y `gpt-6-luna`.
- [x] Se mantiene compresión, lectura opcional de EAN/UPC, vista previa, corrección manual y búsqueda posterior.
- [x] Se añadió CORS limitado para el origen de Capacitor Android.
- [ ] Configurar binding D1 `ECOCOMPRA_DB` y aplicar la migración remota.
- [ ] Configurar `OPENAI_API_KEY` y `PHOTO_AI_ENABLED=true` en Cloudflare.
- [ ] Probar fotografías reales desde Android una vez desplegada la rama.

## Estado heredado del proyecto

- La rama principal conserva la aplicación original; no se modifica.
- La PWA original continúa en `/index.html`.
- La landing pública sigue en `web/`.
- La app existente concentra gran parte de su lógica en un HTML monolítico; esta entrega lo reutiliza deliberadamente para no reconstruirlo.
- Las búsquedas comerciales, EcoScore y certificaciones siguen sujetas a fuentes y evidencia disponibles; no se presentan como verificadas por el agente.

## Límites importantes

- El código versionado no significa que las funciones estén desplegadas o activadas en producción.
- Android requiere Android Studio, JDK, SDK y una compilación local o CI para obtener el APK.
- La IA utiliza API externa facturada por separado de ChatGPT Plus; los endpoints permanecen desactivados hasta configurar secretos y límites.
- No se almacenan fotografías ni prompts completos en D1.
