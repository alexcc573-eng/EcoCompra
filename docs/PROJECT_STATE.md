# Estado del proyecto EcoCompra

**Fecha de corte:** 20 de diciembre de 2026  
**Rama de trabajo actual:** `feature/android-app`  
**Rama de base:** `feature/ecoai-prototype`  
**Rama principal:** `main` (sin modificar)  
**Versión de trabajo:** 0.19.0

## Aplicación Android — primer APK generado

- [x] Se creó `android-app/` como paquete Capacitor separado.
- [x] El paquete reutiliza la aplicación existente de la raíz; no crea una interfaz alternativa ni reemplaza la PWA.
- [x] El proceso de build copia `index.html`, `assets/`, manifiesto y service worker existentes.
- [x] Se configuró el origen Android `https://appassets.androidplatform.net`.
- [x] Se añadió puente nativo para cámara y galería con Capacitor Camera 8.1.
- [x] La fotografía se entrega al controlador `handleScanFile` existente para conservar compresión, código de barras, EcoVision y corrección manual.
- [x] Se añadieron scripts para preparar, sincronizar, abrir y compilar Android.
- [x] GitHub Actions generó el proyecto Capacitor y compiló `assembleDebug`.
- [x] Se publicó el artefacto `ecocompra-android-debug` (8.1 MB; artefacto GitHub Actions ID `17390310607`).
- [ ] Instalar y probar en un teléfono Android real: cámara, galería, búsqueda, comparador, guardados, enlaces y rendimiento.
- [ ] Ajustar icono y splash screen.
- [ ] Crear firma de producción y APK/AAB release antes de Play Store.

**Ejecución de compilación aprobada:** [GitHub Actions 50685042020](https://github.com/alexcc573-eng/EcoCompra/actions/runs/50685042020).  
El APK generado es de depuración; no es una compilación firmada para distribución en Play Store.

## ECOAI — agente inteligente

- [x] Se creó `POST /api/ecoai` con Responses API y modelo predeterminado `gpt-6-luna`.
- [x] Se añadieron herramientas internas: abrir búsqueda, comparador y escáner; lista de evaluación ambiental; revisión de evidencia ISO; cálculo de costo total.
- [x] Se añadió historial conversacional acotado y contexto opcional de presupuesto, ciudad y prioridad.
- [x] Se aplican validaciones, límites por IP anonimizada y límite global diario mediante D1.
- [x] Se registra consumo de tokens y costo estimado sin almacenar prompts completos.
- [x] El frontend ECOAI intenta usar el endpoint y mantiene orientación local explícita cuando el agente no está activo.
- [x] Se añadieron pruebas automatizadas para el endpoint.
- [ ] Configurar `ECOAI_ENABLED=true`, secreto OpenAI, binding D1 y límites en Cloudflare.
- [ ] Probar tool calling real, conversación, acciones del agente y costo de uso.
- [ ] Conectar el agente con resultados reales de las fuentes comerciales existentes.

## EcoVision — reconocimiento fotográfico

- [x] Endpoint `POST /api/recognize-product` y UI fotográfica ya estaban implementados en la rama base.
- [x] Se conserva el análisis visual con Responses API y `gpt-6-luna`.
- [x] Se mantiene compresión, lectura opcional de EAN/UPC, vista previa, corrección manual y búsqueda posterior.
- [x] Se añadió CORS limitado para el origen de Capacitor Android.
- [ ] Configurar binding D1 `ECOCOMPRA_DB` y aplicar la migración remota.
- [ ] Configurar `OPENAI_API_KEY` y `PHOTO_AI_ENABLED=true` en Cloudflare.
- [ ] Probar fotografías reales desde Android después del despliegue.

## Validación automatizada

Ejecución aprobada: [GitHub Actions 50685041960](https://github.com/alexcc573-eng/EcoCompra/actions/runs/50685041960).
- [x] `npm run validate`.
- [x] `npm run test:photo`.
- [x] `npm run test:ecoai`.
- [x] Validación del HTML y del sitio público.
- [x] Pruebas de EcoVision y ECOAI con respuestas simuladas.

Las pruebas automatizadas no sustituyen la prueba en teléfono físico ni acreditan llamadas reales a OpenAI.

## Estado heredado del proyecto

- La rama principal conserva la aplicación original; no se modifica.
- La PWA original continúa en `/index.html`.
- La landing pública sigue en `web/`.
- La app existente concentra gran parte de su lógica en un HTML monolítico; esta entrega lo reutiliza deliberadamente para no reconstruirlo.
- Las búsquedas comerciales, EcoScore y certificaciones siguen sujetas a fuentes y evidencia disponibles; no se presentan como verificadas por ECOAI.

## Límites importantes

- El APK debug está compilado y disponible como artefacto de GitHub Actions, pero no se ha instalado en un dispositivo físico.
- El código versionado no significa que las funciones de IA estén desplegadas o activadas en producción.
- La IA utiliza API externa facturada por separado de ChatGPT Plus; los endpoints permanecen desactivados hasta configurar secretos, D1 y límites.
- No se almacenan fotografías ni prompts completos en D1.
