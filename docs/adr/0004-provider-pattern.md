# ADR 0004 - Provider pattern para integraciones

## Estado

Aceptado.

## Decisión

Delivery, pagos, WhatsApp y OCR usan interfaces y providers mock. No se introducen credenciales ni SDKs reales en Phase 0.

## Consecuencia

Las integraciones reales se podrán sustituir por adapters concretos sin cambiar los módulos de producto.
