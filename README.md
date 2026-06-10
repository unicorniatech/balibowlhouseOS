# BaliBowlHouse OS

Restaurant Operating System para BaliBowlHouse, especializado en poke bowls.

Phase 0 construye la foundation técnica: Next.js, TypeScript, Tailwind, shadcn/ui, Prisma, PostgreSQL, Zustand, mock data, contratos de integración y documentación de arquitectura. No hay APIs reales, credenciales reales ni integraciones productivas.

## Comandos

```bash
npm run dev
npm run lint
npm run build
npm run db:generate
npm run db:validate
npm run db:push
npm run db:seed
npm run db:studio
```

## Base de datos local con PostgreSQL

Phase 1C usa PostgreSQL local para validar persistencia real con Prisma y mantiene fallback offline/local cuando la DB no responde.

1. Copia `.env.example` a `.env` si necesitas configurar el entorno local.

```bash
cp .env.example .env
```

En Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

2. Levanta PostgreSQL con Docker Compose.

```bash
docker compose up -d
```

3. Sincroniza el schema Prisma en la DB dev.

```bash
npm run db:push
```

4. Carga mock data persistido para POS, KDS, Barra, Customer Display y Corte operativo.

```bash
npm run db:seed
```

5. Abre Prisma Studio para inspeccionar datos.

```bash
npm run db:studio
```

Connection string dev:

```env
DATABASE_URL="postgresql://balibowlhouse:balibowlhouse_dev@localhost:5432/balibowlhouse_os?schema=public"
```

## Módulos preparados

- POS
- KDS
- Barra de bebidas
- Delivery Hub
- Inventario
- Recetas
- Producción
- Compras
- CRM
- Loyalty
- Reportes
- Settings
- Mobile API
- QR Ordering
- Customer Display
- Customer PWA: `/club`, `/order`, `/reviews`, `/rewards`

## Documentación

- [README técnico](docs/README-TECHNICAL.md)
- [Roadmap](docs/ROADMAP.md)
- [Plan de implementación](docs/IMPLEMENTATION-PLAN.md)
- [Entidades principales](docs/ENTITIES.md)
- [Diagramas de dominio](docs/DOMAIN-DIAGRAMS.md)
- [ADRs](docs/adr)
