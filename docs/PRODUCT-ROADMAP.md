# Hoja de ruta de EcoCompra

## Estado de esta entrega

- Se recupera la aplicación web v0.16 como base funcional.
- Se incorpora estructura de repositorio, PWA, documentación y validación sintáctica.
- Esta publicación no implica que todas las integraciones externas estén operativas en todo momento.

## Próximas prioridades

1. **Búsqueda y cobertura:** normalizar consultas, permitir varias fuentes y mostrar múltiples ofertas comparables por producto.
2. **Datos verificables:** registrar tienda, precio observado, moneda, fecha/hora, URL y disponibilidad; distinguir dato confirmado de estimación.
3. **Imágenes:** priorizar imágenes del catálogo/fabricante y fallback visual cuando no haya imagen fiable.
4. **Comparación técnica:** atributos normalizados, variantes exactas, garantía y relación calidad-precio.
5. **Impacto ambiental:** separar huella estimada de certificación; documentar metodología, límites y fuentes.
6. **Normas y certificaciones:** no inferir cumplimiento ISO por marca o categoría; enlazar certificado, titular, alcance y vigencia.
7. **Calidad:** pruebas automatizadas, accesibilidad, rendimiento, seguridad y observabilidad.
8. **Backend opcional:** proxy seguro para APIs de terceros, límites de uso y gestión de secretos fuera del cliente.

## Criterios de aceptación

- Ningún precio/oferta aparece como actual sin fecha y fuente.
- Las variantes de producto se comparan solo cuando son equivalentes o la diferencia queda explícita.
- Las certificaciones se etiquetan como verificadas únicamente con evidencia documental trazable.
- Los errores o límites de proveedores se comunican sin inventar resultados.
