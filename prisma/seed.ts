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

async function main() {
  const tenant = await prisma.tenant.upsert({
    where: { slug: "balibowlhouse" },
    update: {},
    create: {
      name: "BaliBowlHouse",
      slug: "balibowlhouse",
      locale: "es-MX",
    },
  });

  const branch = await prisma.branch.create({
    data: {
      tenantId: tenant.id,
      name: "BaliBowlHouse Centro",
      timezone: "America/Mexico_City",
      currency: "MXN",
    },
  });

  const roleNames = ["OWNER", "ADMIN", "MANAGER", "CASHIER", "KITCHEN", "BEVERAGE_STATION"] as const;
  const roles = await Promise.all(
    roleNames.map((name) =>
      prisma.role.create({
        data: {
          tenantId: tenant.id,
          name,
          description: `Rol mock ${name} para foundation extensible.`,
        },
      }),
    ),
  );

  const users = await Promise.all([
    prisma.user.create({ data: { tenantId: tenant.id, branchId: branch.id, name: "Maya Owner", email: "owner@balibowlhouse.mock" } }),
    prisma.user.create({ data: { tenantId: tenant.id, branchId: branch.id, name: "Sofi Caja", email: "caja@balibowlhouse.mock" } }),
    prisma.user.create({ data: { tenantId: tenant.id, branchId: branch.id, name: "Leo Cocina", email: "cocina@balibowlhouse.mock" } }),
    prisma.user.create({ data: { tenantId: tenant.id, branchId: branch.id, name: "Nico Barra", email: "barra@balibowlhouse.mock" } }),
  ]);

  await Promise.all(
    users.map((user, index) =>
      prisma.userRole.create({
        data: {
          userId: user.id,
          roleId: roles[Math.min(index, roles.length - 1)].id,
        },
      }),
    ),
  );

  const [bowls, drinks] = await Promise.all([
    prisma.category.create({ data: { branchId: branch.id, name: "Poke Bowls", sortOrder: 1 } }),
    prisma.category.create({ data: { branchId: branch.id, name: "Bebidas", sortOrder: 2 } }),
  ]);

  const [kitchenStation, beverageStation] = await Promise.all([
    prisma.kitchenStation.create({ data: { branchId: branch.id, name: "Cocina fría", code: "KDS-COLD" } }),
    prisma.beverageStation.create({ data: { branchId: branch.id, name: "Barra de bebidas", code: "BEV-01" } }),
  ]);

  const baliBowl = await prisma.product.create({
    data: {
      branchId: branch.id,
      categoryId: bowls.id,
      name: "Bali Bowl Salmón",
      description: "Arroz, salmón, mango, pepino, edamame y salsa ponzu mock.",
      sku: "BBH-BOWL-SALMON",
      routeTarget: "KITCHEN",
      variants: { create: [{ name: "Regular", price: 189, isDefault: true }] },
    },
  });

  const matcha = await prisma.product.create({
    data: {
      branchId: branch.id,
      categoryId: drinks.id,
      name: "Matcha Limón",
      description: "Bebida fresca mock con matcha y limón.",
      sku: "BBH-DRINK-MATCHA",
      routeTarget: "BEVERAGE",
      variants: { create: [{ name: "16 oz", price: 79, isDefault: true }] },
    },
  });

  await Promise.all([
    prisma.routingRule.create({
      data: {
        branchId: branch.id,
        productId: baliBowl.id,
        target: "KITCHEN",
        kitchenStationId: kitchenStation.id,
      },
    }),
    prisma.routingRule.create({
      data: {
        branchId: branch.id,
        productId: matcha.id,
        target: "BEVERAGE",
        beverageStationId: beverageStation.id,
      },
    }),
  ]);

  const ingredients = await Promise.all(
    [
      ["Arroz sushi", "kg", 8],
      ["Salmón", "kg", 2],
      ["Mango", "kg", 1],
      ["Pepino", "kg", 1],
      ["Edamame", "kg", 1],
      ["Matcha", "g", 100],
    ].map(([name, unit, reorderPoint]) =>
      prisma.ingredient.create({
        data: {
          branchId: branch.id,
          name: String(name),
          unit: String(unit),
          reorderPoint: Number(reorderPoint),
        },
      }),
    ),
  );

  const recipe = await prisma.recipe.create({
    data: {
      productId: baliBowl.id,
      name: "Receta Bali Bowl Salmón",
      yieldQty: 1,
      yieldUnit: "bowl",
      ingredients: {
        create: ingredients.slice(0, 5).map((ingredient, index) => ({
          ingredientId: ingredient.id,
          quantity: [0.18, 0.12, 0.05, 0.05, 0.04][index],
          unit: ingredient.unit,
          wasteFactor: 0.03,
        })),
      },
    },
  });

  const location = await prisma.inventoryLocation.create({
    data: { branchId: branch.id, name: "Almacén principal", type: "MAIN" },
  });

  await Promise.all(
    ingredients.map((ingredient) =>
      prisma.stockItem.create({
        data: {
          ingredientId: ingredient.id,
          locationId: location.id,
          quantity: ingredient.unit === "g" ? 1000 : 10,
        },
      }),
    ),
  );

  const tables = await Promise.all(
    ["T1", "T2", "T3", "Terraza"].map((code, index) =>
      prisma.diningTable.create({
        data: {
          branchId: branch.id,
          code,
          name: index < 3 ? `Mesa ${index + 1}` : "Terraza",
          seats: index < 3 ? 2 + index : 4,
        },
      }),
    ),
  );

  const customer = await prisma.customer.create({
    data: {
      name: "Ana Valeria",
      phone: "+525500000001",
      email: "ana.mock@example.com",
      source: "QR",
      loyaltyAccount: {
        create: {
          points: 120,
          tier: "CLUB_BALI",
        },
      },
    },
  });

  const order = await prisma.order.create({
    data: {
      branchId: branch.id,
      customerId: customer.id,
      tableId: tables[0].id,
      cashierId: users[1].id,
      source: "POS",
      status: "PREPARING",
      subtotal: 268,
      total: 268,
      items: {
        create: [
          {
            productId: baliBowl.id,
            nameSnapshot: "Bali Bowl Salmón",
            quantity: 1,
            unitPrice: 189,
            total: 189,
            routeTarget: "KITCHEN",
          },
          {
            productId: matcha.id,
            nameSnapshot: "Matcha Limón",
            quantity: 1,
            unitPrice: 79,
            total: 79,
            routeTarget: "BEVERAGE",
          },
        ],
      },
      payments: {
        create: {
          method: "SPEI_TRANSFER",
          status: "MANUAL_REVIEW",
          amount: 268,
          reference: "SPEI-MOCK-001",
        },
      },
    },
  });

  const cashShift = await prisma.cashShift.create({
    data: {
      branchId: branch.id,
      openedById: users[1].id,
      openingAmount: 1500,
      notes: "Apertura mock para Phase 0.",
    },
  });

  await prisma.cashMovement.create({
    data: {
      cashShiftId: cashShift.id,
      userId: users[1].id,
      type: "OPENING",
      amount: 1500,
      notes: "Fondo inicial mock.",
    },
  });

  const [customerTicketTemplate, kitchenTemplate, beverageTemplate] = await Promise.all([
    prisma.printTemplate.create({ data: { name: "Ticket cliente mock", type: "CUSTOMER_TICKET", content: "BALIBOWLHOUSE {{order.total}}" } }),
    prisma.printTemplate.create({ data: { name: "Ticket cocina mock", type: "KITCHEN_TICKET", content: "COCINA {{items}}" } }),
    prisma.printTemplate.create({ data: { name: "Ticket barra mock", type: "BEVERAGE_TICKET", content: "BARRA {{items}}" } }),
  ]);

  const printer = await prisma.printer.create({
    data: { branchId: branch.id, name: "Impresora Caja Mock", kind: "THERMAL_80MM", isDefault: true },
  });

  await prisma.printJob.create({
    data: {
      printerId: printer.id,
      templateId: customerTicketTemplate.id,
      orderId: order.id,
      status: "QUEUED",
      payload: { orderId: order.id, qrReview: "https://reviews.mock/balibowlhouse" },
      offlineQueuedAt: new Date(),
    },
  });

  const reward = await prisma.reward.create({
    data: {
      name: "Topping gratis",
      description: "Recompensa mock por primera reseña validada.",
      pointsCost: 0,
    },
  });

  const campaign = await prisma.reviewCampaign.create({
    data: {
      branchId: branch.id,
      name: "Reseña en ticket BaliBowlHouse",
      qrSlug: "balibowlhouse-ticket-review",
      rewards: {
        create: {
          rewardId: reward.id,
          points: 50,
          onlyFirstReview: true,
          requiresApproval: true,
        },
      },
    },
  });

  await prisma.customerReviewIntent.create({
    data: {
      reviewCampaignId: campaign.id,
      customerId: customer.id,
      orderId: order.id,
      status: "CREATED",
      reviewUrl: "https://reviews.mock/balibowlhouse-ticket-review",
    },
  });

  await Promise.all([
    prisma.deliveryChannel.create({ data: { provider: "UBER_EATS", name: "Uber Eats Mock" } }),
    prisma.deliveryChannel.create({ data: { provider: "RAPPI", name: "Rappi Mock" } }),
    prisma.deliveryChannel.create({ data: { provider: "DIDI_FOOD", name: "DiDi Food Mock" } }),
    prisma.supplier.create({ data: { branchId: branch.id, name: "Proveedor del Pacífico Mock", phone: "+525500000099" } }),
    prisma.qrSession.create({ data: { tableId: tables[1].id, token: "qr-mock-mesa-2" } }),
    prisma.ocrDocument.create({
      data: {
        source: "PURCHASE_INVOICE",
        fileName: "factura-proveedor-mock.pdf",
        rawText: "Factura mock: arroz sushi, salmon, mango.",
        extractions: {
          create: [
            { field: "supplier", value: "Proveedor del Pacífico Mock", confidence: 0.98 },
            { field: "total", value: "1430.00", confidence: 0.96 },
          ],
        },
      },
    }),
    prisma.whatsappConversation.create({
      data: {
        customerPhone: "+525500000001",
        customerId: customer.id,
        status: "OPEN",
        messages: {
          create: [
            { direction: "INBOUND", body: "Hola, quiero pedir un bowl", intent: "START_ORDER" },
            { direction: "OUTBOUND", body: "Claro, te paso el menú mock de BaliBowlHouse." },
          ],
        },
      },
    }),
  ]);

  await prisma.productionBatch.create({
    data: {
      branchId: branch.id,
      recipeId: recipe.id,
      batchCode: "PROD-MOCK-001",
      status: "PLANNED",
      producedQty: 12,
      producedUnit: "bowl",
    },
  });

  const promotion = await prisma.promotion.create({
    data: {
      branchId: branch.id,
      name: "Combo Bowl + Bebida",
      code: "BALI-COMBO",
      description: "Promoción mock para campañas futuras.",
      rules: {
        create: {
          type: "FIXED_DISCOUNT",
          value: 25,
          conditions: { requires: ["bowl", "drink"], minSubtotal: 200 },
        },
      },
      coupons: {
        create: {
          customerId: customer.id,
          code: "ANA-BALI-25",
          maxUses: 1,
        },
      },
    },
  });

  await prisma.notificationTemplate.create({
    data: {
      branchId: branch.id,
      name: "Review reward approved",
      channel: "WHATSAPP",
      subject: "Tu recompensa BaliBowlHouse",
      body: "Gracias por tu reseña. Ya tienes tu recompensa lista.",
      variables: { customerName: true, rewardName: true },
      notifications: {
        create: {
          branchId: branch.id,
          customerId: customer.id,
          channel: "WHATSAPP",
          status: "QUEUED",
          title: "Recompensa pendiente",
          body: "Ana, cuando validemos tu reseña tendrás un topping gratis.",
          payload: { promotionCode: promotion.code },
        },
      },
    },
  });

  await prisma.productBuilderTemplate.create({
    data: {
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

  await prisma.costSnapshot.create({
    data: {
      branchId: branch.id,
      name: "Costeo mock inicial",
      notes: "Snapshot base para Bali AI y analítica avanzada.",
      productCosts: {
        create: [
          {
            productId: baliBowl.id,
            ingredientCost: 72,
            laborCost: 18,
            packagingCost: 12,
            totalCost: 102,
            targetPrice: 189,
            marginPercent: 46.03,
            metadata: { recipeId: recipe.id },
          },
          {
            productId: matcha.id,
            ingredientCost: 21,
            laborCost: 8,
            packagingCost: 6,
            totalCost: 35,
            targetPrice: 79,
            marginPercent: 55.7,
          },
        ],
      },
    },
  });

  await prisma.auditLog.create({
    data: {
      tenantId: tenant.id,
      branchId: branch.id,
      userId: users[1].id,
      action: "PHASE_0_SEED_CREATED",
      entityName: "Tenant",
      entityId: tenant.id,
      after: { name: tenant.name, branch: branch.name },
      metadata: { mode: "mock" },
    },
  });

  await prisma.eventLog.create({
    data: {
      tenantId: tenant.id,
      branchId: branch.id,
      name: "foundation.seed.completed",
      category: "system",
      source: "seed",
      payload: {
        orders: 1,
        promotions: 1,
        productCosts: 2,
      },
    },
  });

  void kitchenTemplate;
  void beverageTemplate;
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
