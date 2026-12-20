# Hoja de ruta de EcoCompra

## Progreso de la versión 0.19.0

- [x] Conservar la aplicación web/PWA existente como fuente común.
- [x] Crear un paquete Android independiente con Capacitor sin rehacer la interfaz.
- [x] Integrar cámara nativa y galería con el flujo EcoVision ya existente.
- [x] Crear el endpoint ECOAI con function calling y herramientas internas.
- [x] Conectar el chat existente de ECOAI al endpoint y mantener fallback local transparente.
- [x] Añadir validaciones automatizadas para EcoVision y ECOAI.
- [ ] Completar la compilación Android en CI y validar el APK.
- [ ] Probar cámara, galería, permisos, navegación y rendimiento en un dispositivo Android real.
- [ ] Desplegar y activar los endpoints IA en Cloudflare tras revisar costos y límites.

## Estado de esta entrega

La rama `feature/android-app` se basa en `feature/ecoai-prototype`. El código Android reutiliza el `index.html` y los recursos que ya existían. No reemplaza la PWA ni altera `main`.

## Próximas prioridades

1. **Validación Android:** completar el APK debug, instalarlo en teléfonos reales y revisar cámara, galería, enlaces y comportamiento de navegación.
2. **Activación IA:** configurar el binding D1, el Secret de OpenAI, CORS y límites antes de activar EcoVision y ECOAI.
3. **Búsqueda y cobertura:** normalizar consultas, permitir varias fuentes y mostrar múltiples ofertas comparables por producto.
4. **Datos verificables:** registrar tienda, precio observado, moneda, fecha/hora, URL y disponibilidad; distinguir dato confirmado de estimación.
5. **Comparación técnica:** atributos normalizados, variantes exactas, garantía y relación calidad-precio.
6. **Impacto ambiental:** separar huella estimada de certificación; documentar metodología, límites y fuentes.
7. **Normas y certificaciones:** no inferir cumplimiento ISO por marca o categoría; enlazar certificado, titular, alcance y vigencia.
8. **Agente conectado a datos:** entregar a ECOAI resultados reales del buscador y fichas verificables, no solo herramientas de navegación.
9. **Conectores comerciales:** añadir adaptadores autorizados cuando existan APIs o feeds disponibles.
10. **Calidad:** pruebas automatizadas, accesibilidad, rendimiento, seguridad y observabilidad.

## Criterios de aceptación

- Ningún precio/oferta aparece como actual sin fecha y fuente.
- Las variantes de producto se comparan solo cuando son equivalentes o la diferencia queda explícita.
- Las certificaciones se etiquetan como verificadas únicamente con evidencia documental trazable.
- Los errores o límites de proveedores se comunican sin inventar resultados.
- La aplicación Android utiliza la misma lógica de producto que la PWA.
- La cámara Android entrega una imagen al flujo EcoVision existente y permite corregir manualmente el producto identificado.
- ECOAI solo ejecuta acciones permitidas por sus herramientas y no afirma haber consultado datos que no obtuvo.
