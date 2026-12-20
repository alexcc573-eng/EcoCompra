# Informe de pruebas

**Fecha:** 20 de diciembre de 2026  
**Rama:** `feature/ecoai-prototype`  
**Versión:** 0.18.0

## Validación automatizada

Última ejecución verificada de GitHub Actions: **50682904461**.  
Estado: **success**.

- `npm run validate`: correcto.
  - Sintaxis del JavaScript inline de la aplicación principal.
  - Validación de la landing, metadatos, enlaces locales, CSS y JavaScript.
- `npm run test:photo`: correcto.
  - 6 pruebas automatizadas del endpoint EcoVision.

## Casos cubiertos por las pruebas de EcoVision

1. El endpoint permanece desactivado si no se activa explícitamente en el servidor.
2. Rechaza cuerpos de solicitud que superan el límite.
3. Rechaza formatos de imagen no permitidos.
4. Rechaza solicitudes desde un origen distinto.
5. Reconoce un producto en una respuesta simulada del proveedor, normaliza los campos y registra tokens/coste estimado.
6. Devuelve un error controlado cuando falta el binding D1.

Las pruebas del proveedor usan una respuesta simulada. No representan una llamada real facturada a OpenAI ni prueban la precisión con fotografías del mundo real.

## Pruebas pendientes antes de producción

- Configurar y verificar el binding D1 `ECOCOMPRA_DB`.
- Aplicar la migración en la base remota.
- Configurar `OPENAI_API_KEY` como secreto y habilitar EcoVision en Pages.
- Confirmar que Cloudflare Pages despliega la ruta `/api/recognize-product`.
- Probar fotografías reales de celulares, ropa, calzado, alimentos y electrodomésticos.
- Comprobar la búsqueda posterior y la corrección manual del nombre.
- Revisar consumo real, límites, logs y política de datos del proveedor.
- Revisar la interfaz en móvil y escritorio y comprobar errores de consola.

## Alcance de la validación

La aprobación de GitHub Actions confirma las comprobaciones automatizadas del repositorio. No demuestra que el servicio esté desplegado en Cloudflare ni que el secreto, D1 o el proveedor de IA estén configurados. No se declara producción activa hasta completar esas comprobaciones.


## Panel ISO — revisión de implementación

- [x] Se verificó que la ficha de producto contiene un bloque de certificaciones y normas ambientales.
- [x] Los enlaces de referencia apuntan a páginas oficiales de ISO y al portal IAF CertSearch.
- [x] El estado por defecto es «Sin certificado verificado para este modelo» y aclara que falta de evidencia no equivale a ausencia de certificación.
- [ ] `npm run validate` y pruebas de regresión del repositorio: pendientes de ejecución en un entorno de trabajo clonado.
- [ ] Prueba visual en móvil/escritorio y prueba real de búsqueda de certificados: pendientes.

No se declara verificación automática ni despliegue en producción. El panel es una guía de verificación manual hasta conectar una fuente/API autorizada.
