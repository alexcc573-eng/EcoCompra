# Arquitectura de EcoCompra

## 1. Arquitectura observada en el repositorio

### Cliente actual

- Aplicación web estática/PWA servida desde `index.html`.
- Paquete Android Capacitor en `android-app/`, que reutiliza el HTML y los recursos de la raíz.
- CSS y JavaScript integrados en el documento principal.
- Datos y preferencias locales mediante `localStorage`.
- Manifiesto PWA en `manifest.webmanifest`.
- Service worker en `sw.js`.
- Recursos vectoriales en `assets/`.
- Consultas externas realizadas desde el navegador, sujetas a CORS y políticas de cada proveedor.

### Ausencias generales

La aplicación todavía no dispone de un backend general de dominio, autenticación de usuarios, conectores comerciales server-side, tareas programadas ni persistencia completa de productos. Ahora existen dos endpoints específicos —EcoVision y ECOAI—, pero no equivalen a una API de dominio completa ni sustituyen conectores reales de tiendas.

## 2. Estructura relevante

```text
/
├── index.html
├── manifest.webmanifest
├── sw.js
├── functions/
│   └── api/
│       ├── recognize-product.js
│       └── ecoai.js
├── android-app/
│   ├── capacitor.config.json
│   ├── src/mobile-bridge.js
│   └── scripts/
├── migrations/
│   └── 0001_ai_usage.sql
├── scripts/
│   ├── validate.mjs
│   ├── validate-site.mjs
│   └── photo-recognition.test.mjs
├── web/
│   ├── index.html
│   └── assets/
│       ├── site.css
│       └── site.js
└── docs/
```

## 3. EcoVision — flujo implementado

1. La interfaz permite tomar una fotografía o seleccionar un archivo.
2. El navegador muestra una vista previa y comprime la imagen a JPEG antes de enviarla.
3. Si el navegador admite BarcodeDetector, intenta leer EAN/UPC localmente y envía el código como pista opcional.
4. La interfaz envía la imagen al endpoint `POST /api/recognize-product`.
5. Cloudflare Pages Functions valida origen, método, tamaño, tipo de imagen, límites de uso y configuración.
6. El endpoint consulta la tabla D1 `ai_usage`, calcula el hash de la IP y registra la solicitud.
7. La Responses API de OpenAI analiza la imagen con `gpt-6-luna`.
8. El endpoint normaliza la respuesta para devolver nombre, marca, modelo, categoría, búsqueda sugerida, texto visible, observaciones y confianza estimada.
9. La interfaz muestra el resultado para revisión y permite editar la búsqueda antes de consultar tiendas.

### Contrato del endpoint

- Ruta: `POST /api/recognize-product`.
- Entrada JSON: `image` (data URL JPEG/PNG/WEBP), `barcode` opcional.
- Salida: `{ ok: true, product, usage }` o un error con código estable.
- Secret: `OPENAI_API_KEY`.
- Variables: `PHOTO_AI_ENABLED`, `PHOTO_AI_HOURLY_LIMIT`, `PHOTO_AI_DAILY_LIMIT`.
- Binding D1: `ECOCOMPRA_DB`.
- Tabla: `ai_usage`.

### Límites y privacidad

- Máximo de imagen procesada: 2 MB; el cliente reduce la resolución a un máximo de 1600 px por lado.
- Máximo del archivo original en el navegador: 15 MB.
- Límite inicial: 8 solicitudes por hora por IP anonimizada y 50 globales por día.
- No se almacenan fotografías ni prompts completos en D1.
- Se registra el consumo de tokens y un coste estimado.
- La fotografía se transmite al proveedor para el análisis. `store: false` evita guardar la respuesta como objeto de Responses, pero no sustituye la revisión de las políticas de datos del proveedor.
- Los resultados visuales no prueban especificaciones internas, autenticidad, certificaciones ni impacto ambiental.

La activación en producción depende de configurar y comprobar el binding D1, el secreto y el despliegue de Pages.

## 4. Arquitectura objetivo

Separar el sistema en capas:

1. **Presentación:** sitio público y PWA.
2. **API/BFF:** endpoints del servidor; validación, autorización, rate limiting y orquestación.
3. **Dominio:** productos, variantes, ofertas, comparaciones, EcoScore, certificaciones y alertas.
4. **Adaptadores:** proveedores de tiendas, catálogos, fuentes ambientales, certificadores y modelos de IA.
5. **Persistencia:** productos, variantes, fuentes, precios observados, usuarios y auditoría.
6. **Tareas programadas:** actualización autorizada de ofertas, historial y alertas.
7. **Observabilidad:** errores, tiempos, límites y consumo de IA.

## 5. Selección tecnológica

La selección final debe seguir la compatibilidad y el costo real:
- Cloudflare Pages para servir el sitio y la PWA.
- Cloudflare Pages Functions / Workers para endpoints server-side.
- Cloudflare D1 como opción inicial de base de datos relacional de bajo costo, sujeto a verificar bindings y límites.
- PostgreSQL/Supabase como alternativa si el modelo de datos, autenticación o consultas requieren capacidades que D1 no cubra adecuadamente.
- JavaScript modular para la evolución gradual del cliente.
- GitHub Actions para validaciones automáticas.
- Adaptadores desacoplados para modelos de IA y fuentes comerciales.

## 6. Datos y trazabilidad

Cada oferta debe incluir como mínimo:
- producto y variante exacta;
- tienda y vendedor cuando esté disponible;
- precio y moneda;
- costo de envío e impuestos conocidos;
- URL de fuente;
- fecha/hora de observación;
- estado de disponibilidad y cómo se confirmó.

Los datos ambientales deben guardar método, unidad, alcance, fuente, fecha y cobertura. Las certificaciones deben distinguir titular, organismo, alcance, ubicación y vigencia.

## 7. Seguridad

- Secretos solo en variables protegidas del servidor.
- Nunca insertar claves privadas en HTML, JavaScript del navegador o Git.
- Validar entradas, origen y permisos en cada endpoint.
- Aplicar rate limiting y límites de gasto para IA.
- Minimizar datos personales y permitir su eliminación.
- Separar rol de administrador y usuario.
- Registrar operaciones administrativas sin almacenar contraseñas ni tokens.
- No ejecutar scraping que viole términos, CAPTCHA o controles de acceso.


## 8. Aplicación Android — paquete Capacitor

La aplicación Android se mantiene como una línea de empaquetado separada en `android-app/`, pero comparte la aplicación web principal.

1. `scripts/prepare-web.mjs` copia el `index.html`, `assets/`, manifiesto y service worker de la raíz.
2. Vite genera `dist/` e integra `src/mobile-bridge.js`.
3. Capacitor carga esos recursos dentro de un WebView Android.
4. El host local `appassets.androidplatform.net` conserva la detección Android ya existente en el cliente.
5. El puente nativo intercepta las acciones de fotografía de EcoVision y ofrece cámara o galería con `@capacitor/camera`.
6. La foto se convierte a `File` y se entrega al mismo evento `change` de `#scan-file` o `#buyer-scan`; así se conserva el procesamiento de imagen y el endpoint existente.
7. Las solicitudes API usan la URL de Cloudflare Pages configurada en `VITE_ECOCOMPRA_API_BASE`.

El proyecto nativo `android/` se genera con `npx cap add android`; no se versiona en esta primera fase. Para compilar se requiere Node 22, JDK 21, Android Studio y Android SDK.

## 9. ECOAI — agente con herramientas internas

`POST /api/ecoai` usa OpenAI Responses API con modelo predeterminado `gpt-6-luna` y function calling.

Herramientas disponibles:
- `open_product_search`: prepara una búsqueda en el buscador existente.
- `open_product_comparator`: abre el comparador existente.
- `open_product_scanner`: abre el escáner de EcoVision.
- `get_environmental_checklist`: devuelve criterios de evaluación sin inventar EcoScore.
- `check_iso_evidence`: organiza la evidencia documental necesaria; no certifica ni consulta registros externos.
- `calculate_total_cost`: suma precio, envío y otros cargos proporcionados.

El endpoint acepta historial acotado y contexto de presupuesto, ciudad y prioridad. Aplica límites horarios/diarios, registra tokens y costo estimado en D1 y no guarda prompts completos. La interfaz conserva el modo de orientación local cuando el endpoint está desactivado.

### Límites funcionales actuales

- Abrir el buscador no equivale a obtener una oferta verificada; el resultado depende de las fuentes comerciales que ya use la app.
- El checklist ambiental no es una medición ni asigna EcoScore por sí solo.
- La herramienta ISO no confirma vigencia ni autenticidad sin consulta al emisor o registro competente.
- La búsqueda web externa no está habilitada en esta entrega.
- La clave de OpenAI solo existe en Cloudflare como Secret.
