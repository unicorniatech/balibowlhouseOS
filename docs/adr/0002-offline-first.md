# ADR 0002 - Offline first y local first

## Estado

Aceptado.

## Decisión

Modelar `Device`, `OfflineSyncLog` y contratos de cola offline desde Phase 0. Zustand será el estado local inicial.

## Consecuencia

POS, KDS e impresión podrán operar aunque la sincronización remota llegue después.
