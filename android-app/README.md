# EcoCompra para Android

Esta carpeta empaqueta la aplicación EcoCompra que ya existe en la raíz del repositorio. **No crea una segunda interfaz ni reemplaza la PWA**: copia el `index.html`, los recursos y la lógica actuales, y los ejecuta dentro de un contenedor Android de Capacitor.

## Qué incluye esta versión

- Aplicación Android independiente con nombre EcoCompra.
- La misma búsqueda, comparadores, catálogo, guardados, perfil y pantallas que ya existen en la aplicación web.
- Cámara nativa y selector de galería mediante Capacitor Camera 8.1.
- Las fotos pasan al mismo flujo EcoVision ya implementado: compresión, lectura de código de barras cuando el dispositivo lo admite, endpoint de reconocimiento y corrección manual.
- ECOAI conectado al endpoint de agente con herramientas internas para abrir el buscador, comparador y escáner, calcular costos y orientar la revisión ambiental e ISO.
- La clave del proveedor de IA permanece en Cloudflare; nunca se incluye en el APK.

## APK de prueba disponible

La primera compilación debug se generó correctamente en GitHub Actions.

- [Abrir compilación Android y descargar el artefacto](https://github.com/alexcc573-eng/EcoCompra/actions/runs/50685042020)
- Nombre del artefacto: `ecocompra-android-debug`.
- Dentro del ZIP encontrarás `app-debug.apk`.

Esta compilación es para pruebas en dispositivos; no es una versión firmada para Play Store.

## Instalar en un teléfono Android

1. Descarga el artefacto desde la ejecución de GitHub Actions indicada arriba.
2. Descomprime el ZIP y copia `app-debug.apk` al teléfono.
3. Abre el APK desde el teléfono.
4. Si Android lo solicita, autoriza temporalmente la instalación desde esa fuente.
5. Instala y abre EcoCompra.
6. Concede el permiso de cámara cuando pruebes el escáner.

## Pruebas que faltan en dispositivo físico

- Tomar una fotografía desde la cámara.
- Seleccionar una imagen de la galería.
- Verificar que la imagen aparece en el flujo de escaneo existente.
- Comprobar búsqueda, comparador, guardados, navegación y enlaces.
- Revisar si el teléfono conserva el proceso al cambiar entre cámara y aplicación.

El reconocimiento con IA requiere que Cloudflare tenga desplegados y activados los endpoints. Si aún no están configurados, el APK puede instalarse y abrir la interfaz, pero EcoVision y ECOAI no realizarán llamadas reales al proveedor.

## Requisitos para compilar localmente en Windows

1. Node.js 22.12 o superior.
2. Android Studio instalado.
3. JDK 21.
4. Android SDK y un dispositivo físico o emulador Android.
5. El repositorio EcoCompra descargado en tu equipo.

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

Antes de activar los endpoints, aplica la migración existente `migrations/0001_ai_usage.sql` a D1. No habilites las llamadas hasta comprobar el secreto, el binding y los límites.

## Límites

- El proyecto nativo `android/` se genera con Capacitor; no se versiona en esta primera fase.
- El APK debug no es una versión de producción ni una app firmada para Play Store.
- La activación de IA depende del despliegue de Pages y de la configuración privada de Cloudflare.
- La búsqueda de tiendas sigue dependiendo de las fuentes comerciales existentes; ECOAI no inventa precios ni disponibilidad.
