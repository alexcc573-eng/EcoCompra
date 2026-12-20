# EcoCompra para Android

Esta carpeta empaqueta la aplicación EcoCompra que ya existe en la raíz del repositorio. **No crea una segunda interfaz ni reemplaza la PWA**: copia el `index.html`, los recursos y la lógica actuales, y los ejecuta dentro de un contenedor Android de Capacitor.

## Qué incluye esta versión

- Aplicación Android independiente con nombre EcoCompra.
- La misma búsqueda, comparadores, catálogo, guardados, perfil y pantallas que ya existen en la aplicación web.
- Cámara nativa y selector de galería mediante Capacitor Camera.
- Las fotos pasan al mismo flujo EcoVision ya implementado: compresión, lectura de código de barras cuando el dispositivo lo admite, endpoint de reconocimiento y corrección manual del resultado.
- ECOAI conectado al nuevo endpoint de agente con herramientas internas para abrir el buscador, comparador y escáner, calcular costo total y orientar la revisión ambiental e ISO.
- La clave del proveedor de IA permanece en Cloudflare; nunca se incluye en el APK.

## Requisitos en Windows

1. Node.js 22.12 o superior.
2. Android Studio instalado.
3. JDK 21.
4. Android SDK y un dispositivo físico o emulador Android.
5. El repositorio EcoCompra descargado en tu equipo.

## Preparar el proyecto

Abre una terminal de VS Code y ejecuta:

```powershell
cd android-app
npm install
npm run setup:android
npm run open:android
```

Android Studio abrirá el proyecto nativo. Selecciona un emulador o conecta tu teléfono con depuración USB y pulsa **Run**.

Para generar el APK de prueba desde la terminal:

```powershell
npm run build:apk
```

El archivo se genera en:

```
android/app/build/outputs/apk/debug/app-debug.apk
```

## Actualizar la app Android cuando cambie la aplicación web

Los archivos de `www/` y `dist/` se generan automáticamente a partir de la aplicación de la raíz. No los edites manualmente.

Después de actualizar el proyecto principal:

```powershell
npm run sync:android
```

## Dirección del backend

Por defecto, la app usa `https://ecocompra.pages.dev` para las funciones API. Puedes cambiarla al compilar:

```powershell
$env:VITE_ECOCOMPRA_API_BASE="https://tu-dominio.pages.dev"
npm run build
```

El dominio debe desplegar las funciones de esta rama. El servidor también debe permitir el origen nativo `https://appassets.androidplatform.net` en `APP_ALLOWED_ORIGINS`.

## Activación de EcoVision y ECOAI

La app Android no lleva claves API. En Cloudflare Pages deben configurarse de forma privada:

- D1 binding: `ECOCOMPRA_DB`.
- Secret: `OPENAI_API_KEY`.
- Variable: `APP_ALLOWED_ORIGINS=https://appassets.androidplatform.net`.
- Variable para fotos: `PHOTO_AI_ENABLED=true`.
- Variable para el agente: `ECOAI_ENABLED=true`.
- Opcional: `ECOAI_MODEL=gpt-6-luna`, `ECOAI_HOURLY_LIMIT=20`, `ECOAI_DAILY_LIMIT=200`.

Antes de activar los endpoints, aplica la migración existente `migrations/0001_ai_usage.sql` a D1. No habilites las llamadas hasta comprobar el secreto, el binding y los límites de uso.

## Estado y limitaciones

- El código de Android y el empaquetado están preparados en esta rama; el proyecto nativo `android/` lo genera Capacitor en tu equipo o en CI.
- Este repositorio no puede compilar el APK en tu computadora ni instalarlo en tu teléfono desde GitHub. Debes ejecutar los comandos anteriores con Android Studio y Android SDK instalados.
- La activación real de las funciones IA depende del despliegue de Pages y de la configuración privada de Cloudflare.
- La búsqueda de tiendas sigue dependiendo de las fuentes comerciales ya existentes y de sus respuestas; ECOAI no inventa disponibilidad ni precios.
