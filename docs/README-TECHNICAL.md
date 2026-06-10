# README técnico

## Objetivo

BaliBowlHouse OS es un Restaurant Operating System offline first y local first para operar POS, cocina, barra, delivery, inventario, compras, CRM, loyalty, QR ordering, WhatsApp commerce, OCR y reportes.

Phase 0 solo establece arquitectura, modelo de datos, estructura modular, seed mock y decisiones técnicas. Las integraciones reales quedan fuera de esta fase.

## Stack

- Frontend: Next.js App Router, TypeScript, Tailwind, shadcn/ui.
- Backend: Server Actions y API Routes.
- Datos: PostgreSQL con Prisma.
- Estado local: Zustand.
- Integraciones: provider pattern con adapters mock.

## Estructura

```txt
src/app              Rutas de producto y PWA
src/components       UI compartida y shell
src/domains          Lógica por dominio
src/lib              Branding, roles, offline, sync, mock data
src/store            Zustand stores
src/server           Server actions, API handlers y services futuros
prisma               Schema y seed mock
docs                 Arquitectura, ADRs y roadmap
```

## Branding mock

- Nombre: BaliBowlHouse
- Idioma: es-MX
- Logo placeholder: BBH
- Colores temporales: verde profundo, menta, acento amarillo.
- Menú mock: poke bowls, bebidas, ingredientes, precios y estaciones.

## Integraciones mock

- Delivery: Uber Eats, Rappi, DiDi Food.
- Pagos: Mercado Pago mock provider.
- WhatsApp: bot mock por intents.
- OCR: extracción mock de factura/compra.

## Validación

Los comandos esperados al cerrar Phase 0 son:

```bash
npm run lint
npm run build
npm run prisma:generate
npm run prisma:validate
```
