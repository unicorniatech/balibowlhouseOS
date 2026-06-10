# Roadmap técnico

## Phase 0 - Foundation

- Proyecto Next.js base.
- shadcn/ui y Tailwind.
- Prisma schema normalizado.
- Seed mock.
- Estructura modular.
- Provider interfaces.
- ADRs y diagramas.

## Phase 1A - POS Shell Funcional

- Catálogo mock navegable. Implementado.
- Carrito POS con Zustand persistido. Implementado.
- Mesas. Implementado.
- Crear pedido mock. Implementado.
- Pago mock efectivo/SPEI manual. Implementado.
- CashShift abierto/cerrado. Implementado.
- PaymentVerification preparado en schema para SPEI.
- PrintJob mock para ticket cliente. Implementado.
- QR Loyalty y QR Reseña en ticket. Implementado como simulación visual.

## Phase 1B - KDS y Barra

- Tickets por estación. Implementado.
- RoutingRule por `routeTarget` de producto. Implementado en mock local.
- Estados: pendiente, preparando, listo, entregado. Implementado.
- Customer Display consume estado agregado de cocina y barra. Implementado.
- Bowl Builder MVP. Implementado sin inventario real.
- Reimpresión mock. Pendiente.

## Phase 1C - Persistencia Operativa Prisma

- Server Actions para persistir Order, OrderItem, Payment, KitchenTicket, KitchenTicketItem y PrintJob. Implementado.
- CashShift, CashMovement y PaymentVerification SPEI. Implementado con fallback local.
- Carga de snapshot persistido en POS, KDS, Barra y Customer Display. Implementado.
- Corte operativo: efectivo, SPEI, pedidos, tickets cocina/barra y prints. Implementado.
- Customer Display modo TV con columnas Preparando/Listos y fullscreen. Implementado.

## Phase 2 - Inventario, Recetas y Producción

- Consumo automático por venta.
- Movimientos de inventario.
- Producción por lote.
- Merma.
- Compras y recepción.

## Phase 3 - CRM, Loyalty y Reviews

- Perfil cliente.
- Historial de pedidos.
- Puntos y recompensas.
- ReviewCampaign en ticket.
- Validación manual inicial.

## Phase 4 - QR, PWA y WhatsApp Mock

- Customer PWA.
- QR ordering simulado.
- WhatsApp bot mock.
- Rewards y club.

## Phase 5 - Offline Sync

- Persistencia local real.
- Cola offline.
- Reconciliación.
- Conflictos.

## Phase 6 - Integraciones reales

- Mercado Pago.
- WhatsApp Business.
- Delivery APIs.
- OCR real.
