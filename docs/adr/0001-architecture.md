# ADR 0001 - Arquitectura modular con Next.js App Router

## Estado

Aceptado.

## Decisión

Usar Next.js App Router con TypeScript como base full-stack. Cada dominio vive en `src/domains`, las rutas en `src/app` y los contratos compartidos en `src/lib`.

## Consecuencia

El sistema puede crecer por módulo sin mezclar POS, cocina, inventario, CRM e integraciones externas.
