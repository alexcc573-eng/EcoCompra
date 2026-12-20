# EcoCompra 2.0 — Plan maestro

**Misión:** evolucionar EcoCompra hacia una plataforma de decisiones de compra que combine comparación, ahorro, información ambiental y asistencia inteligente, manteniendo trazabilidad y transparencia.

**Mercado inicial:** Perú, comenzando por Huancavelica.  
**Asistente:** ECOAI.  
**Eslogan:** Compra inteligentemente, ahorra dinero y protege el planeta.

## Principios no negociables

1. No inventar precios, disponibilidad, envíos, certificaciones, especificaciones ni métricas ambientales.
2. Mostrar fuente, fecha, alcance y nivel de confianza cuando exista información externa.
3. Diferenciar datos verificados, estimaciones, datos de demostración y datos faltantes.
4. No interpretar la ausencia de evidencia como prueba de buen o mal desempeño.
5. Preservar la aplicación existente y desarrollar en ramas independientes.
6. No publicar claves ni consumir servicios de pago sin autorización expresa.
7. Respetar las condiciones de uso y los límites de las fuentes comerciales.
8. Diseñar primero para móvil, accesibilidad y conexiones de baja velocidad.
9. No hacer que la búsqueda de productos dependa de una base de datos propia: consultar fuentes externas cuando el usuario busque.
10. Mantener datos personales, favoritos y preferencias localmente, salvo que más adelante se apruebe expresamente una sincronización con cuenta.

## Ecosistema objetivo

- **EcoCompra Web:** sitio público de presentación, ayuda y acceso.
- **EcoCompra App:** aplicación de consumo y comparación.
- **ECOAI:** asistente con acceso controlado a herramientas.
- **EcoAdmin:** administración de fuentes, calidad, seguridad y consumo, si se requiere.
- **EcoBackend:** endpoints server-side, adaptadores comerciales y proveedores de IA; no presupone una base de datos central.

## Capacidades objetivo

- EcoVision: identificación por imagen, OCR y código de barras.
- EcoCompare: comparación por categoría y variante.
- EcoFinder: búsqueda de ofertas y costo total en tiendas y web.
- EcoScore: evaluación ambiental con metodología y cobertura visibles.
- EcoCertify: revisión de certificaciones con evidencia trazable.
- EcoWatch: seguimiento y alertas, sujeto a fuentes autorizadas.
- EcoPrice History: historial de precios, solo si se aprueba una fuente y persistencia apropiadas.
- EcoHistory: favoritos, búsquedas y actividad personal almacenados localmente.
- ECOAI: asistente conversacional y orquestador de herramientas.

La presencia de una capacidad en este documento no significa que esté completamente operativa.

## Experiencia de usuario objetivo

Cinco secciones principales: Inicio, Guardados, Escanear, ECOAI y Perfil.  
Tres acciones prioritarias: buscar, fotografiar y preguntar a ECOAI.  
La ficha de producto integra ofertas, características e impacto documentado, revelando detalles progresivamente.

## Fases oficiales

| Fase | Alcance | Estado al 20-12-2026 |
|---|---|---|
| 0 | Auditoría del repositorio, respaldo y continuidad | En curso |
| 1 | Sitio público y conexión con la PWA | En curso |
| 2 | Rediseño gradual de la aplicación y ficha universal | Pendiente |
| 3 | API/BFF, conectores, validación y protección de consumo | En implementación |
| 4 | EcoVision | Implementado en código; falta activar y probar en dispositivo |
| 5 | EcoFinder y fuentes de ofertas | Búsqueda en cinco tiendas implementada; ampliar fuentes |
| 6 | EcoCompare avanzado | Parcial; ampliar pruebas |
| 7 | EcoScore por categoría | Parcial; validar evidencia y cobertura |
| 8 | EcoCertify | Checklist inicial; falta consulta verificable de registros |
| 9 | EcoHistory | Almacenamiento local existente; validar y ampliar |
| 10 | EcoWatch | Pendiente |
| 11 | EcoPrice History | Pendiente; requiere decidir persistencia y fuente |
| 12 | ECOAI | Implementado en código; falta activar y probar con servicios reales |
| 13 | EcoAdmin | Pendiente, solo si el alcance lo necesita |
| 14 | Planes Free/Premium | Pendiente; sin cobros |
| 15 | Pruebas funcionales, seguridad y rendimiento | En curso |
| 16 | Piloto con usuarios | Pendiente |

## Fuentes y servicios

- Catálogos públicos VTEX conectados mediante Cloudflare Pages Functions.
- Brave Search para búsqueda web ampliada, si se configura su clave.
- OpenAI Responses API para ECOAI y EcoVision, si se configura su clave.
- APIs oficiales, feeds y programas autorizados para futuros conectores.
- Cloudflare Rate Limiting opcional para proteger endpoints sin una base de datos.

## Persistencia

La arquitectura inicial no requiere D1 ni otra base central para buscar, comparar, conversar o escanear. Los favoritos y preferencias se guardan localmente. Solo se evaluará una base de datos si el producto requiere cuentas, sincronización multidispositivo, listas compartidas o historial centralizado, y después de aprobar ese cambio.

## Criterios de salida

Una fase se considera completada solo cuando:
- existe implementación versionada;
- se ejecutan pruebas adecuadas y se documentan resultados;
- los errores y limitaciones conocidos quedan registrados;
- no se compromete la rama principal ni los datos existentes;
- se actualizan PROJECT_STATE, CHANGELOG, TEST_REPORT y NEXT_STEPS.
