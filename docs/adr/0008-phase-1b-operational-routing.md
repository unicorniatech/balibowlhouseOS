# ADR 0008 - Flujo operativo interno local para Phase 1B

## Estado

Aceptado.

## Decisión

Modelar el flujo Phase 1B en Zustand persistido: POS crea pedidos y tickets por estación, `routeTarget` decide si un item va a cocina, barra o ambas, y cada estación actualiza su ticket visual.

## Consecuencia

Customer Display puede reflejar estados agregados en tiempo real local sin inventario real, CRM ni APIs externas. El flujo queda listo para reemplazar persistencia mock por Prisma/Server Actions en una fase posterior.
