# EcoCompra 2.0 — Plan maestro

**Misión:** evolucionar EcoCompra hacia una plataforma de decisiones de compra que combine comparación, ahorro, información ambiental y asistencia inteligente, manteniendo trazabilidad y transparencia.

**Mercado inicial:** Perú, comenzando por Huancavelica.  
**Asistente previsto:** ECOAI.  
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

## Ecosistema objetivo

- **EcoCompra Web:** sitio público de presentación, ayuda y acceso.
- **EcoCompra App:** aplicación de consumo y comparación.
- **ECOAI:** asistente con acceso controlado a herramientas.
- **EcoAdmin:** administración de catálogo, fuentes, calidad, seguridad y consumo.
- **EcoBackend:** servicios, base de datos, conectores y proveedores de IA.

## Capacidades objetivo

- EcoVision: identificación por imagen, OCR y código de barras.
- EcoCompare: comparación por categoría y variante.
- EcoFinder: búsqueda de ofertas y costo total.
- EcoScore: evaluación ambiental con metodología y cobertura visibles.
- EcoCertify: consulta de certificaciones con evidencia trazable.
- EcoWatch: seguimiento y alertas.
- EcoPrice History: historial de precios observados.
- EcoHistory: favoritos, búsquedas y actividad personal.
- ECOAI: asistente conversacional y orquestador de herramientas.

Las capacidades son objetivos de producto; su presencia en este documento no significa que ya estén operativas.

## Experiencia de usuario objetivo

Cinco secciones principales: Inicio, Guardados, Escanear, ECOAI y Perfil.  
Tres acciones prioritarias: buscar, fotografiar y preguntar a ECOAI.  
La ficha de producto debe integrar ofertas, historial, impacto, certificaciones y características, revelando detalles progresivamente.

## Fases oficiales

| Fase | Alcance | Estado al 20-12-2026 |
|---|---|---|
| 0 | Auditoría del repositorio, respaldo y continuidad | En curso |
| 1 | Sitio público y conexión clara con la PWA | En curso |
| 2 | Rediseño de la aplicación y ficha universal | Pendiente |
| 3 | Backend, base de datos, autenticación y seguridad | Pendiente de verificación técnica |
| 4 | EcoVision | Pendiente |
| 5 | EcoFinder y fuentes de ofertas | Pendiente |
| 6 | EcoCompare avanzado | Parcial en prototipo; ampliar |
| 7 | EcoScore por categoría | Parcial en prototipo; validar |
| 8 | EcoCertify | Pendiente |
| 9 | EcoHistory | Pendiente de validar y ampliar |
| 10 | EcoWatch | Pendiente |
| 11 | EcoPrice History | Pendiente |
| 12 | ECOAI | Pendiente |
| 13 | EcoAdmin | Pendiente |
| 14 | Planes Free/Premium | Pendiente; sin cobros |
| 15 | Pruebas funcionales, seguridad y rendimiento | Pendiente |
| 16 | Piloto con usuarios | Pendiente |

## Criterios de salida

Una fase se considera completada solo cuando:
- existe implementación versionada;
- se ejecutan pruebas adecuadas y se documentan resultados;
- los errores y limitaciones conocidos quedan registrados;
- no se compromete la rama principal ni los datos existentes;
- se actualizan PROJECT_STATE, CHANGELOG, TEST_REPORT y NEXT_STEPS.

## Alcance de esta primera entrega

La fase 0 documenta la situación real del repositorio. La fase 1 incorpora una página pública independiente en `web/`, sin reemplazar la PWA existente en la raíz.