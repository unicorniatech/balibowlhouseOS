# Plan de implementación por fases

## Phase 0

Crear foundation sin operación productiva:

- Schema Prisma.
- Seed mock.
- Rutas base.
- Provider contracts.
- Documentación.

## Phase 1A

Construir POS operativo con datos mock:

- Pantalla POS.
- Catálogo.
- Carrito.
- Mesas.
- Órdenes.
- CashShift.
- PaymentVerification para SPEI.
- PrintJob para ticket cliente.
- QR Loyalty.
- QR Reseña.
- Persistencia local básica con Zustand.

## Phase 1B

Construir operación interna:

- KDS.
- Barra de bebidas.
- RoutingRule.
- Estados de pedido.
- Customer Display.
- KitchenTicket visual.
- BeverageTicket visual.
- Bowl Builder MVP sin inventario real.

## Phase 1C

Persistencia operativa sin APIs externas:

- Server Actions con Prisma.
- Fallback local/offline en Zustand.
- Snapshot persistido para pantallas operativas.
- Corte operativo.
- Customer Display para TV.

## Phase 2

Activar inventario:

- Descuento por receta.
- Movimientos.
- Producción.
- Compras.
- OCR mock conectado.

## Phase 3

Activar cliente:

- CRM.
- Loyalty.
- Reviews.
- Rewards.
- Customer PWA.
