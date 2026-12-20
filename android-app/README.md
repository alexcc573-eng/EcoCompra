# EcoCompra para Android

Esta carpeta empaqueta la aplicación EcoCompra existente de la raíz. **No crea una segunda interfaz ni reemplaza la PWA**: usa Capacitor para ejecutar la misma aplicación en Android.

## Qué incluye

- Aplicación Android EcoCompra.
- Búsqueda de catálogos en Promart, plazaVea, Oechsle, Coolbox y Metro mediante Cloudflare Pages Functions.
- Búsqueda web ampliada mediante Brave Search cuando se configura su clave.
- Comparador, productos guardados, perfil y pantallas existentes.
- Cámara y galería nativas mediante Capacitor Camera.
- EcoVision y ECOAI mediante endpoints privados en Cloudflare.
- ECOAI con herramientas para consultar tiendas y web, abrir comparador y escáner, evaluar criterios ambientales, revisar evidencia ISO y calcular costos.

## Sin base de datos obligatoria

EcoCompra no requiere Cloudflare D1, `ECOCOMPRA_DB` ni migraciones SQL para buscar productos, usar el comparador, guardar favoritos en el dispositivo o llamar a los endpoints de IA.

- Las ofertas se consultan en las tiendas y fuentes externas al momento de buscar.
- Los favoritos y preferencias se guardan localmente en el teléfono.
- Las conversaciones no se guardan en una base de datos de EcoCompra.
- No se incluye ninguna clave de proveedor en el APK.

## Configuración del backend

La aplicación Android usa por defecto `https://ecocompra.pages.dev`. El dominio debe desplegar las funciones de esta rama. Si el proyecto Pages usa otro dominio:

```powershell
$env:VITE_ECOCOMPRA_API_BASE="https://tu-dominio.pages.dev"
npm run build
```

En Cloudflare Pages configura:

- Secret `OPENAI_API_KEY` para ECOAI y EcoVision.
- Secret `BRAVE_SEARCH_API_KEY` para la búsqueda web ampliada.
- Variable `APP_ALLOWED_ORIGINS=https://appassets.androidplatform.net`.
- Variable `ECOAI_ENABLED=true` cuando se autorice activar el agente.
- Variable `PHOTO_AI_ENABLED=true` cuando se autorice el reconocimiento fotográfico.
- Variable `WEB_SEARCH_ENABLED=true` para habilitar Brave Search.

No configures D1 ni ejecutes migraciones. Las consultas directas a las cinco tiendas no requieren claves de búsqueda web.

Para limitar el consumo se pueden añadir bindings opcionales de Cloudflare Rate Limiting: `STORE_SEARCH_LIMITER`, `ECOAI_LIMITER`, `PHOTO_AI_LIMITER` y `WEB_SEARCH_LIMITER`. Configura también límites de gasto en las cuentas de los proveedores.

## Descargar APK de prueba

La primera compilación debug fue generada antes de restaurar el proxy de tiendas y la búsqueda web. Descarga la compilación más reciente desde el workflow Android de la rama `feature/android-app` una vez que termine correctamente:

- [GitHub Actions — EcoCompra Android build](https://github.com/alexcc573-eng/EcoCompra/actions/workflows/android.yml?query=branch%3Afeature%2Fandroid-app)

El artefacto `ecocompra-android-debug` contiene `app-debug.apk`. Es un APK debug para pruebas, no una versión firmada para Play Store.

## Instalar en un teléfono

1. Descarga y descomprime el artefacto.
2. Copia `app-debug.apk` al teléfono.
3. Abre el archivo e instala EcoCompra.
4. Autoriza la instalación desde esa fuente si Android lo solicita.
5. Concede el permiso de cámara cuando pruebes el escáner.

## Pruebas en dispositivo físico

- Navegación entre Inicio, Guardados, Escanear, ECOAI y Perfil.
- Búsqueda en las cinco tiendas.
- Resultados web ampliados.
- Comparador y orden por precio.
- Cámara y selección de galería.
- ECOAI consultando tiendas y web.
- Favoritos persistentes localmente.

La IA solo responderá realmente si Cloudflare tiene desplegados los endpoints y configuradas las claves de proveedor. Si Brave no está configurado, la búsqueda de tiendas conectadas seguirá disponible.

## Requisitos para compilar localmente en Windows

1. Node.js 22.12 o superior.
2. Android Studio.
3. JDK 21.
4. Android SDK y dispositivo físico o emulador.

```powershell
cd android-app
npm install
npm run setup:android
npm run open:android
```

Para generar un APK debug desde terminal:

```powershell
npm run build:apk
```

## Actualizar Android

Los archivos `www/` y `dist/` se generan desde la aplicación de la raíz; no los edites manualmente.

```powershell
npm run sync:android
```

El APK debug no es una versión de producción ni una app firmada para Play Store.
