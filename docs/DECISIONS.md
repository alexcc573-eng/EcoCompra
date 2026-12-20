# Registro de decisiones técnicas

## 2026-12-20 — Desarrollo en rama independiente

**Decisión:** trabajar en `feature/ecoai-prototype` y no modificar `main` durante la implementación inicial.  
**Motivo:** conservar una referencia estable y facilitar revisión/rollback.

## 2026-12-20 — Página pública separada

**Decisión:** crear la landing page en `web/` y conservar la aplicación existente en `/index.html`.  
**Motivo:** el plan exige distinguir EcoCompra Web de EcoCompra App y no reconstruir ni reemplazar el prototipo funcional.

## 2026-12-20 — Sin dependencias visuales externas

**Decisión:** desarrollar la landing con HTML, CSS y JavaScript nativos, sin fuentes, imágenes ni frameworks remotos.  
**Motivo:** reducir costo, peso, puntos de fallo y solicitudes externas.

## 2026-12-20 — Estados de disponibilidad explícitos

**Decisión:** etiquetar funciones como prototipo existente, en evolución, en desarrollo o planificado.  
**Motivo:** no anunciar como activas funcionalidades que aún no están integradas o verificadas.

## 2026-12-20 — Datos de demostración identificados

**Decisión:** no usar precios, descuentos, EcoScore o certificaciones ficticias en la landing. La ilustración es conceptual y está etiquetada como tal.  
**Motivo:** mantener confianza y evitar publicidad engañosa.

## 2026-12-20 — Backend no declarado como conectado

**Decisión:** documentar D1/Cloudflare como pendiente de verificación en el repositorio.  
**Motivo:** el historial de conversación no sustituye una comprobación del código de binding y del deployment.