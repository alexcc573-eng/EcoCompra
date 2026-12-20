# EcoCompra

EcoCompra es una plataforma para explorar productos, comparar alternativas, revisar ofertas y evaluar evidencia de precio, calidad e impacto ambiental.

## Aplicación web existente

La aplicación principal se conserva en `index.html`, con su estructura PWA, recursos y lógica actuales. Esta sigue siendo la fuente común de interfaz y funcionalidades.

Para ejecutarla localmente:

```bash
npx serve .
```

Abre la URL local que indique el servidor. Para probar la PWA, usa localhost o HTTPS.

## Aplicación Android

La rama `feature/android-app` incorpora una aplicación Android independiente mediante Capacitor. **No reconstruye EcoCompra desde cero**: empaqueta la aplicación web que ya existe en la raíz y añade el acceso nativo a cámara y galería.

Consulta `android-app/README.md` para instalar dependencias, generar el proyecto nativo, abrir Android Studio y compilar el APK de prueba.

## Reconocimiento fotográfico y ECOAI

- EcoVision mantiene el flujo de reconocimiento por fotografía existente y lo conecta a la cámara nativa en Android.
- ECOAI incorpora un endpoint de agente con herramientas internas para abrir búsqueda, comparador y escáner, revisar evidencia ambiental/ISO y calcular costos.
- Las funciones de IA permanecen desactivadas hasta configurar el secreto de OpenAI, el binding D1 y las variables de activación en Cloudflare Pages.
- No se incluyen claves privadas en el cliente ni en el APK.

## Estructura principal

- `index.html`: aplicación web existente.
- `manifest.webmanifest` y `sw.js`: soporte PWA.
- `assets/`: recursos de la aplicación.
- `functions/api/recognize-product.js`: endpoint EcoVision.
- `functions/api/ecoai.js`: endpoint del agente ECOAI.
- `migrations/0001_ai_usage.sql`: tabla de uso de IA en D1.
- `android-app/`: contenedor Android Capacitor y puente nativo de cámara.
- `web/`: landing pública independiente.
- `docs/`: arquitectura, estado, configuración y hoja de ruta.

## Consideraciones

Las consultas a tiendas y fuentes externas dependen de sus APIs, políticas CORS, límites y disponibilidad. No todas las tiendas exponen catálogos consultables directamente. Las certificaciones ISO y las declaraciones ambientales solo deben presentarse como verificadas cuando exista documentación trazable y vigente. El agente no inventa precios, stock ni envíos.

## Validación

Desde la raíz del repositorio:

```bash
npm run validate
npm test
```

Para preparar Android, sigue `android-app/README.md`.

## Licencia

MIT. Consulta `LICENSE`.
