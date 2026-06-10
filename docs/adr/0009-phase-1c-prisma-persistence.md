# ADR 0009 - Persistencia operativa Prisma con fallback local

## Estado

Aceptado.

## Decisión

Phase 1C mantiene Zustand como capa local/offline y agrega Server Actions para persistir la operación en Prisma. Las acciones intentan guardar `Order`, `OrderItem`, `Payment`, `KitchenTicket`, `KitchenTicketItem`, `PrintJob`, `CashShift`, `CashMovement` y `PaymentVerification`. Si Prisma o PostgreSQL no están disponibles, la UI conserva el flujo local y marca el modo como offline.

## Consecuencia

El restaurante puede validar el flujo POS → cocina/barra → cliente con persistencia real cuando exista DB, sin perder ergonomía local durante desarrollo o fallas de conexión.
