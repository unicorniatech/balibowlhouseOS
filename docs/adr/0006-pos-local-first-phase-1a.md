# ADR 0006 - POS local first para Phase 1A

## Estado

Aceptado.

## Decisión

Construir el POS de Phase 1A como una experiencia cliente con Zustand persistido en `localStorage`. Los pedidos, turno de caja, tickets y cola de impresión se guardan localmente como mock operativo.

## Consecuencia

El equipo puede validar flujo de caja, carrito, SPEI manual, ticket y QR sin depender todavía de base de datos real ni APIs externas.
