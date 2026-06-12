import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({
  adapter: new PrismaPg(pool),
  log: ["error", "warn"],
});

const tenantId = "tenant_balibowlhouse";
const branchId = "branch_balibowlhouse_centro";
const cashierId = "user_cashier_mock";
const kitchenUserId = "user_kitchen_mock";
const beverageUserId = "user_beverage_mock";
const kitchenStationId = "station_kitchen_cold";
const beverageStationId = "station_beverage_01";
const printerId = "printer_cashier_mock";
const customerTicketTemplateId = "template_customer_ticket_mock";
const kitchenTicketTemplateId = "template_kitchen_ticket_mock";
const beverageTicketTemplateId = "template_beverage_ticket_mock";
const orderId = "order_seed_phase_1c";
const kitchenTicketId = "kitchen_ticket_seed_phase_1c";
const beverageTicketId = "beverage_ticket_seed_phase_1c";
const printJobId = "print_seed_phase_1c";
const cashShiftId = "shift_seed_phase_1c";

async function main() {
  const tenant = await prisma.tenant.upsert({
    where: { slug: "balibowlhouse" },
    update: { id: tenantId, name: "BaliBowlHouse", locale: "es-MX" },
    create: { id: tenantId, name: "BaliBowlHouse", slug: "balibowlhouse", locale: "es-MX" },
  });

  const branch = await prisma.branch.upsert({
    where: { id: branchId },
    update: { tenantId: tenant.id, name: "BaliBowlHouse Centro" },
    create: {
      id: branchId,
      tenantId: tenant.id,
      name: "BaliBowlHouse Centro",
      timezone: "America/Mexico_City",
      currency: "MXN",
    },
  });

  const roles = await Promise.all(
    (["OWNER", "ADMIN", "MANAGER", "CASHIER", "KITCHEN", "BEVERAGE_STATION"] as const).map((name) =>
      prisma.role.upsert({
        where: { tenantId_name: { tenantId: tenant.id, name } },
        update: {},
        create: { tenantId: tenant.id, name, description: `Rol mock ${name} extensible.` },
      }),
    ),
  );

  const users = await Promise.all([
    prisma.user.upsert({
      where: { id: cashierId },
      update: { tenantId: tenant.id, branchId: branch.id },
      create: { id: cashierId, tenantId: tenant.id, branchId: branch.id, name: "Sofi Caja", email: "caja@balibowlhouse.mock" },
    }),
    prisma.user.upsert({
      where: { id: kitchenUserId },
      update: { tenantId: tenant.id, branchId: branch.id },
      create: { id: kitchenUserId, tenantId: tenant.id, branchId: branch.id, name: "Leo Cocina", email: "cocina@balibowlhouse.mock" },
    }),
    prisma.user.upsert({
      where: { id: beverageUserId },
      update: { tenantId: tenant.id, branchId: branch.id },
      create: { id: beverageUserId, tenantId: tenant.id, branchId: branch.id, name: "Nico Barra", email: "barra@balibowlhouse.mock" },
    }),
  ]);

  await Promise.all(
    users.map((user, index) =>
      prisma.userRole.upsert({
        where: { userId_roleId: { userId: user.id, roleId: roles[index + 3]?.id ?? roles[0].id } },
        update: {},
        create: { userId: user.id, roleId: roles[index + 3]?.id ?? roles[0].id },
      }),
    ),
  );

  const [bowlsCategory, drinksCategory, extrasCategory] = await Promise.all([
    prisma.category.upsert({
      where: { id: "category_bowls" },
      update: { branchId: branch.id, name: "Poke Bowls", sortOrder: 1 },
      create: { id: "category_bowls", branchId: branch.id, name: "Poke Bowls", sortOrder: 1 },
    }),
    prisma.category.upsert({
      where: { id: "category_drinks" },
      update: { branchId: branch.id, name: "Bebidas", sortOrder: 2 },
      create: { id: "category_drinks", branchId: branch.id, name: "Bebidas", sortOrder: 2 },
    }),
    prisma.category.upsert({
      where: { id: "category_extras" },
      update: { branchId: branch.id, name: "Extras", sortOrder: 3 },
      create: { id: "category_extras", branchId: branch.id, name: "Extras", sortOrder: 3 },
    }),
  ]);

  const [kitchenStation, beverageStation] = await Promise.all([
    prisma.kitchenStation.upsert({
      where: { id: kitchenStationId },
      update: { branchId: branch.id, name: "Cocina fría", code: "KDS-COLD" },
      create: { id: kitchenStationId, branchId: branch.id, name: "Cocina fría", code: "KDS-COLD" },
    }),
    prisma.beverageStation.upsert({
      where: { id: beverageStationId },
      update: { branchId: branch.id, name: "Barra de bebidas", code: "BEV-01" },
      create: { id: beverageStationId, branchId: branch.id, name: "Barra de bebidas", code: "BEV-01" },
    }),
  ]);

  const products = [
    {
      id: "bali-bowl-salmon",
      categoryId: bowlsCategory.id,
      name: "Bali Bowl Salmón",
      description: "Arroz sushi, salmón, mango, pepino, edamame y salsa ponzu.",
      price: 189,
      routeTarget: "KITCHEN" as const,
    },
    {
      id: "tropical-tuna",
      categoryId: bowlsCategory.id,
      name: "Tropical Tuna Bowl",
      description: "Atún, arroz, piña, cebollín, ajonjolí y spicy mayo.",
      price: 179,
      routeTarget: "KITCHEN" as const,
    },
    {
      id: "veggie-bali",
      categoryId: bowlsCategory.id,
      name: "Veggie Bali Bowl",
      description: "Tofu, mix verde, edamame, pepino, zanahoria y ponzu.",
      price: 159,
      routeTarget: "KITCHEN" as const,
    },
    {
      id: "matcha-limon",
      categoryId: drinksCategory.id,
      name: "Matcha Limón",
      description: "Matcha frío con limón, hielo y toque dulce.",
      price: 79,
      routeTarget: "BEVERAGE" as const,
    },
    {
      id: "agua-coco",
      categoryId: drinksCategory.id,
      name: "Agua de Coco",
      description: "Agua de coco fría con garnish tropical.",
      price: 69,
      routeTarget: "BEVERAGE" as const,
    },
    {
      id: "extra-avocado",
      categoryId: extrasCategory.id,
      name: "Extra Aguacate",
      description: "Porción extra para bowls.",
      price: 29,
      routeTarget: "KITCHEN" as const,
    },
  ];

  for (const product of products) {
    await prisma.product.upsert({
      where: { id: product.id },
      update: {
        branchId: branch.id,
        categoryId: product.categoryId,
        name: product.name,
        description: product.description,
        routeTarget: product.routeTarget,
      },
      create: {
        id: product.id,
        branchId: branch.id,
        categoryId: product.categoryId,
        name: product.name,
        description: product.description,
        sku: `BBH-${product.id.toUpperCase()}`,
        routeTarget: product.routeTarget,
        variants: { create: { name: "Regular", price: product.price, isDefault: true } },
      },
    });
  }

  await Promise.all([
    prisma.routingRule.upsert({
      where: { id: "routing_bali_bowl_salmon" },
      update: { target: "KITCHEN", kitchenStationId: kitchenStation.id },
      create: {
        id: "routing_bali_bowl_salmon",
        branchId: branch.id,
        productId: "bali-bowl-salmon",
        target: "KITCHEN",
        kitchenStationId: kitchenStation.id,
      },
    }),
    prisma.routingRule.upsert({
      where: { id: "routing_matcha_limon" },
      update: { target: "BEVERAGE", beverageStationId: beverageStation.id },
      create: {
        id: "routing_matcha_limon",
        branchId: branch.id,
        productId: "matcha-limon",
        target: "BEVERAGE",
        beverageStationId: beverageStation.id,
      },
    }),
  ]);

  const tables = await Promise.all(
    [
      ["table_t1", "t1", "Mesa 1"],
      ["table_t2", "t2", "Mesa 2"],
      ["table_t3", "t3", "Mesa 3"],
    ].map(([id, code, name]) =>
      prisma.diningTable.upsert({
        where: { id },
        update: { branchId: branch.id, code, name },
        create: { id, branchId: branch.id, code, name, seats: 2 },
      }),
    ),
  );

  const customer = await prisma.customer.upsert({
    where: { phone: "+525500000001" },
    update: { name: "Ana Valeria", source: "QR" },
    create: {
      name: "Ana Valeria",
      phone: "+525500000001",
      email: "ana.mock@example.com",
      source: "QR",
      loyaltyAccount: { create: { points: 120, tier: "CLUB_BALI" } },
    },
  });

  await Promise.all([
    prisma.printTemplate.upsert({
      where: { id: customerTicketTemplateId },
      update: {},
      create: { id: customerTicketTemplateId, name: "Ticket cliente mock", type: "CUSTOMER_TICKET", content: "BALIBOWLHOUSE {{order.total}}" },
    }),
    prisma.printTemplate.upsert({
      where: { id: kitchenTicketTemplateId },
      update: {},
      create: { id: kitchenTicketTemplateId, name: "Ticket cocina mock", type: "KITCHEN_TICKET", content: "COCINA {{items}}" },
    }),
    prisma.printTemplate.upsert({
      where: { id: beverageTicketTemplateId },
      update: {},
      create: { id: beverageTicketTemplateId, name: "Ticket barra mock", type: "BEVERAGE_TICKET", content: "BARRA {{items}}" },
    }),
    prisma.printer.upsert({
      where: { id: printerId },
      update: { branchId: branch.id, name: "Impresora Caja Mock" },
      create: { id: printerId, branchId: branch.id, name: "Impresora Caja Mock", kind: "THERMAL_80MM", isDefault: true },
    }),
  ]);

  await prisma.cashShift.upsert({
    where: { id: cashShiftId },
    update: { branchId: branch.id, openedById: cashierId, openingAmount: 1500 },
    create: {
      id: cashShiftId,
      branchId: branch.id,
      openedById: cashierId,
      openingAmount: 1500,
      notes: "Apertura persistida para validar Phase 1C.",
    },
  });

  await prisma.cashMovement.upsert({
    where: { id: `${cashShiftId}_opening` },
    update: {},
    create: {
      id: `${cashShiftId}_opening`,
      cashShiftId,
      userId: cashierId,
      type: "OPENING",
      amount: 1500,
      notes: "Fondo inicial seed dev.",
    },
  });

  const order = await prisma.order.upsert({
    where: { id: orderId },
    update: { status: "PENDING", subtotal: 268, total: 268 },
    create: {
      id: orderId,
      branchId: branch.id,
      customerId: customer.id,
      tableId: tables[0].id,
      cashierId,
      source: "POS",
      status: "PENDING",
      subtotal: 268,
      total: 268,
      notes: "Mesa local: t1",
    },
  });

  const [bowlItem, drinkItem] = await Promise.all([
    prisma.orderItem.upsert({
      where: { id: `${order.id}_bali-bowl-salmon` },
      update: { quantity: 1, unitPrice: 189, total: 189 },
      create: {
        id: `${order.id}_bali-bowl-salmon`,
        orderId: order.id,
        productId: "bali-bowl-salmon",
        nameSnapshot: "Bali Bowl Salmón",
        quantity: 1,
        unitPrice: 189,
        total: 189,
        routeTarget: "KITCHEN",
      },
    }),
    prisma.orderItem.upsert({
      where: { id: `${order.id}_matcha-limon` },
      update: { quantity: 1, unitPrice: 79, total: 79 },
      create: {
        id: `${order.id}_matcha-limon`,
        orderId: order.id,
        productId: "matcha-limon",
        nameSnapshot: "Matcha Limón",
        quantity: 1,
        unitPrice: 79,
        total: 79,
        routeTarget: "BEVERAGE",
      },
    }),
  ]);

  await prisma.payment.upsert({
    where: { id: `${order.id}_payment` },
    update: { status: "VERIFIED", amount: 268 },
    create: {
      id: `${order.id}_payment`,
      orderId: order.id,
      method: "SPEI_TRANSFER",
      status: "VERIFIED",
      amount: 268,
      reference: "SPEI-SEED-1C",
    },
  });

  await prisma.paymentVerification.upsert({
    where: { paymentId: `${order.id}_payment` },
    update: { status: "VERIFIED", verifiedAt: new Date(), verifierId: cashierId },
    create: {
      paymentId: `${order.id}_payment`,
      verifierId: cashierId,
      status: "VERIFIED",
      notes: "SPEI confirmado por seed dev.",
      verifiedAt: new Date(),
    },
  });

  const [kitchenTicket, beverageTicket] = await Promise.all([
    prisma.kitchenTicket.upsert({
      where: { id: kitchenTicketId },
      update: { status: "PENDING" },
      create: { id: kitchenTicketId, orderId: order.id, kitchenStationId: kitchenStation.id, status: "PENDING" },
    }),
    prisma.kitchenTicket.upsert({
      where: { id: beverageTicketId },
      update: { status: "PENDING" },
      create: { id: beverageTicketId, orderId: order.id, beverageStationId: beverageStation.id, status: "PENDING" },
    }),
  ]);

  await Promise.all([
    prisma.kitchenTicketItem.upsert({
      where: { id: `${kitchenTicket.id}_${bowlItem.id}` },
      update: { status: "PENDING" },
      create: { id: `${kitchenTicket.id}_${bowlItem.id}`, kitchenTicketId: kitchenTicket.id, orderItemId: bowlItem.id, status: "PENDING" },
    }),
    prisma.kitchenTicketItem.upsert({
      where: { id: `${beverageTicket.id}_${drinkItem.id}` },
      update: { status: "PENDING" },
      create: { id: `${beverageTicket.id}_${drinkItem.id}`, kitchenTicketId: beverageTicket.id, orderItemId: drinkItem.id, status: "PENDING" },
    }),
  ]);

  await prisma.printJob.upsert({
    where: { id: printJobId },
    update: { status: "QUEUED" },
    create: {
      id: printJobId,
      printerId,
      templateId: customerTicketTemplateId,
      orderId: order.id,
      status: "QUEUED",
      payload: {
        loyaltyQrUrl: `https://club.mock.balibowlhouse.mx/order/${order.id}`,
        reviewQrUrl: `https://reviews.mock.balibowlhouse.mx/ticket/${order.id}`,
      },
      offlineQueuedAt: new Date(),
    },
  });

  await prisma.productBuilderTemplate.upsert({
    where: { id: "builder_template_bali_bowl" },
    update: {},
    create: {
      id: "builder_template_bali_bowl",
      branchId: branch.id,
      name: "Arma tu Bowl",
      description: "Constructor mock altamente configurable para bowls.",
      config: {
        steps: [
          { key: "base", label: "Base", min: 1, max: 1, options: ["Arroz sushi", "Mix verde"] },
          { key: "protein", label: "Proteína", min: 1, max: 2, options: ["Salmón", "Atún", "Tofu"] },
          { key: "toppings", label: "Toppings", min: 2, max: 5, options: ["Mango", "Pepino", "Edamame"] },
          { key: "sauce", label: "Salsa", min: 1, max: 2, options: ["Ponzu", "Spicy mayo"] },
        ],
      },
    },
  });

  await prisma.auditLog.create({
    data: {
      tenantId: tenant.id,
      branchId: branch.id,
      userId: cashierId,
      action: "PHASE_1C_DEV_SEED",
      entityName: "Order",
      entityId: order.id,
      after: { orderId: order.id, total: 268, tickets: 2 },
      metadata: { source: "prisma-seed", phase: "1C" },
    },
  });

  await prisma.eventLog.create({
    data: {
      tenantId: tenant.id,
      branchId: branch.id,
      name: "phase1c.seed.completed",
      category: "system",
      source: "seed",
      payload: { orders: 1, kitchenTickets: 1, beverageTickets: 1, printJobs: 1 },
    },
  });

  console.log("Seed Phase 1C OK: branch_balibowlhouse_centro, order_seed_phase_1c, tickets cocina/barra y PrintJob persistidos.");
}

main()
  .then(async () => {
    await prisma.$disconnect();
    await pool.end();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    await pool.end();
    process.exit(1);
  });
