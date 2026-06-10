# ADR 0005 - Reviews, caja, impresión y estaciones como foundation

## Estado

Aceptado.

## Decisión

Incluir desde el schema inicial:

- `ReviewCampaign`, `ReviewReward`, `CustomerReviewIntent`.
- `CashShift`, `CashMovement`, `PaymentVerification`.
- `Printer`, `PrintJob`, `PrintTemplate`.
- `KitchenStation`, `BeverageStation`, `RoutingRule`.

## Consecuencia

La operación puede cubrir reseñas en ticket, recompensa por primera reseña, cortes de caja, SPEI manual, impresión offline y routing a cocina/barra desde las primeras fases.
