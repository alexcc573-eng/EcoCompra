# Informe de pruebas

**Fecha:** 20 de diciembre de 2026  
**Rama:** `feature/ecoai-prototype`

## Auditoría de pruebas existentes

- `package.json` declara el script `validate`.
- `scripts/validate.mjs` lee `index.html` y compila cada bloque JavaScript inline con `vm.Script`.
- No se encontró una suite de 169 pruebas en el repositorio auditado.
- La validación sintáctica no prueba comportamiento de compra, respuestas de tiendas, precios, disponibilidad ni seguridad del backend.

## Pruebas incorporadas en esta fase

- `scripts/validate-site.mjs`: comprueba archivos locales de la landing, metadatos esenciales, enlaces relativos, recursos CSS/JS y sintaxis JavaScript del sitio.
- `.github/workflows/validate.yml`: ejecuta validaciones al hacer push o pull request hacia `main` y en la rama de desarrollo.

## Resultado

**Pendiente de ejecución en GitHub Actions.** No se declara éxito hasta consultar el resultado real del workflow.

## Pruebas manuales pendientes

- Vista móvil 360 px y 390 px.
- Vista tablet 768 px.
- Escritorio 1280 px y 1440 px.
- Menú móvil con teclado y lector de pantalla.
- Enlaces entre landing y PWA.
- Instalación PWA, actualización de caché y modo offline.
- Comprobación de errores en consola del navegador.
- Revisión de CSP y cabeceras de despliegue.

## Nota de integridad

Una respuesta anterior de la conversación mencionó 169 pruebas aprobadas. Esa cifra no está respaldada por la estructura actual del repositorio: solo se encontró el validador sintáctico descrito arriba. Se corrige el registro para evitar una afirmación no verificable.