# Arquitectura de EcoCompra

## 1. Arquitectura observada en el repositorio

### Cliente actual

- Aplicación estática servida desde `index.html`.
- CSS y JavaScript integrados en el documento principal.
- Datos y preferencias locales mediante `localStorage`.
- Manifiesto PWA en `manifest.webmanifest`.
- Service worker en `sw.js`.
- Recursos vectoriales en `assets/`.
- Consultas externas realizadas desde el navegador, sujetas a CORS y políticas de cada proveedor.

### Ausencias observadas

No se encontró en el repositorio auditado:
- API backend propia.
- Esquema SQL o migraciones D1.
- Binding Cloudflare D1 en configuración versionada.
- Sistema de autenticación general.
- Colas o tareas programadas.
- Proveedor de IA configurado.
- Conectores de tiendas implementados como servicios de servidor.

## 2. Estructura de esta primera evolución

```text
/
├── index.html                 # EcoCompra App existente (se conserva)
├── manifest.webmanifest
├── sw.js
├── assets/
│   └── icon.svg
├── web/
│   ├── index.html             # Nueva página pública
│   └── assets/
│       ├── site.css
│       └── site.js
├── docs/
│   ├── MASTER_PLAN.md
│   ├── PROJECT_STATE.md
│   ├── ARCHITECTURE.md
│   ├── DECISIONS.md
│   ├── CHANGELOG.md
│   ├── NEXT_STEPS.md
│   ├── API_SETUP.md
│   └── TEST_REPORT.md
├── scripts/
│   ├── validate.mjs
│   └── validate-site.mjs
├── .github/workflows/
│   └── validate.yml
└── AGENTS.md
```

## 3. Arquitectura objetivo

Separar el sistema en capas:

1. **Presentación:** sitio público y PWA.
2. **API/BFF:** endpoints del servidor; validación, autorización, rate limiting y orquestación.
3. **Dominio:** productos, variantes, ofertas, comparaciones, EcoScore, certificaciones y alertas.
4. **Adaptadores:** proveedores de tiendas, catálogos, fuentes ambientales, certificadores y modelos de IA.
5. **Persistencia:** productos, variantes, fuentes, precios observados, usuarios y auditoría.
6. **Tareas programadas:** actualización autorizada de ofertas, historial y alertas.
7. **Observabilidad:** errores, tiempos, límites y consumo de IA.

## 4. Selección tecnológica

La selección final debe seguir la compatibilidad y el costo real:
- Cloudflare Pages para servir el sitio y la PWA.
- Cloudflare Workers para endpoints server-side cuando corresponda.
- Cloudflare D1 como opción inicial de base de datos relacional de bajo costo, sujeto a verificar bindings y límites.
- PostgreSQL/Supabase como alternativa si el modelo de datos, autenticación o consultas requieren capacidades que D1 no cubra adecuadamente.
- JavaScript modular para la evolución gradual del cliente.
- GitHub Actions para validaciones automáticas.
- Chart.js u otra librería ligera para gráficos cuando se implemente historial.
- Adaptadores desacoplados para modelos de IA y fuentes comerciales.

No introducir una dependencia o servicio de pago sin una justificación y autorización.

## 5. Datos y trazabilidad

Cada oferta debe incluir como mínimo:
- producto y variante exacta;
- tienda y vendedor cuando esté disponible;
- precio y moneda;
- costo de envío e impuestos conocidos;
- URL de fuente;
- fecha/hora de observación;
- estado de disponibilidad y cómo se confirmó.

Los datos ambientales deben guardar método, unidad, alcance, fuente, fecha y cobertura. Las certificaciones deben distinguir titular, organismo, alcance, ubicación y vigencia.

## 6. Seguridad

- Secretos solo en variables protegidas del servidor.
- Nunca insertar claves privadas en HTML, JavaScript del navegador o Git.
- Validar entradas, origen y permisos en cada endpoint.
- Aplicar rate limiting y límites de gasto para IA.
- Minimizar datos personales y permitir su eliminación.
- Separar rol de administrador y usuario.
- Registrar operaciones administrativas sin almacenar contraseñas ni tokens.
- No ejecutar scraping que viole términos, CAPTCHA o controles de acceso.