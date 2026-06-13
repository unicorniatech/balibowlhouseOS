import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool), log: ["error", "warn"] });

const tenantId = "tenant_balibowlhouse";
const branchId = "branch_balibowlhouse_centro";
const mainLocationId = "location_main_production_local";
const kitchenStationId = "station_kitchen_cold";
const beverageStationId = "station_beverage_01";
const printerId = "printer_cashier_mock";
const customerTicketTemplateId = "template_customer_ticket_mock";
const kitchenTicketTemplateId = "template_kitchen_ticket_mock";
const beverageTicketTemplateId = "template_beverage_ticket_mock";

const roleNames = ["OWNER", "ADMIN", "MANAGER", "CASHIER", "KITCHEN", "BEVERAGE_STATION", "INVENTORY", "FINANCE"] as const;

const users = [
  { id: "user_owner_mock", name: "Owner Local", email: "owner@balibowlhouse.local", role: "OWNER" },
  { id: "user_cashier_mock", name: "Caja Local", email: "caja@balibowlhouse.local", role: "CASHIER" },
  { id: "user_kitchen_mock", name: "Cocina Local", email: "cocina@balibowlhouse.local", role: "KITCHEN" },
  { id: "user_beverage_mock", name: "Barra Local", email: "barra@balibowlhouse.local", role: "BEVERAGE_STATION" },
] as const;

const menu = [
  { id: "bali-bowl-salmon", category: "category_bowls", name: "Bali Bowl Salmón", price: 189, routeTarget: "KITCHEN" as const, description: "Arroz sushi, salmón, mango, pepino, edamame y ponzu." },
  { id: "veggie-bali", category: "category_bowls", name: "Veggie Bali Bowl", price: 159, routeTarget: "KITCHEN" as const, description: "Tofu, mix verde, edamame, pepino, zanahoria y ponzu." },
  { id: "matcha-limon", category: "category_drinks", name: "Matcha Limón", price: 79, routeTarget: "BEVERAGE" as const, description: "Matcha frío con limón y hielo." },
  { id: "agua-coco", category: "category_drinks", name: "Agua de Coco", price: 69, routeTarget: "BEVERAGE" as const, description: "Agua de coco fría con garnish tropical." },
  { id: "extra-avocado", category: "category_extras", name: "Extra Aguacate", price: 29, routeTarget: "KITCHEN" as const, description: "Porción extra para bowls." },
];

const ingredients = [
  { id: "ingredient_arroz_sushi", name: "arroz sushi", unit: "kg", stock: 6, reorderPoint: 2, cost: 42 },
  { id: "ingredient_salmon", name: "salmón", unit: "kg", stock: 3, reorderPoint: 1, cost: 420 },
  { id: "ingredient_tofu", name: "tofu", unit: "kg", stock: 3, reorderPoint: 1, cost: 95 },
  { id: "ingredient_mango", name: "mango", unit: "kg", stock: 2, reorderPoint: 0.8, cost: 68 },
  { id: "ingredient_pepino", name: "pepino", unit: "kg", stock: 2, reorderPoint: 0.8, cost: 28 },
  { id: "ingredient_edamame", name: "edamame", unit: "kg", stock: 2, reorderPoint: 0.8, cost: 110 },
  { id: "ingredient_ponzu", name: "ponzu", unit: "l", stock: 2, reorderPoint: 0.5, cost: 75 },
  { id: "ingredient_matcha", name: "matcha", unit: "kg", stock: 0.5, reorderPoint: 0.2, cost: 560 },
  { id: "ingredient_limon", name: "limón", unit: "kg", stock: 2, reorderPoint: 0.8, cost: 32 },
  { id: "ingredient_agua_coco", name: "agua de coco", unit: "l", stock: 8, reorderPoint: 3, cost: 24 },
  { id: "ingredient_aguacate", name: "aguacate", unit: "kg", stock: 2, reorderPoint: 1, cost: 92 },
];

const recipeIngredients: Record<string, Array<{ ingredientId: string; quantity: number; unit: string }>> = {
  "bali-bowl-salmon": [
    { ingredientId: "ingredient_arroz_sushi", quantity: 0.18, unit: "kg" },
    { ingredientId: "ingredient_salmon", quantity: 0.12, unit: "kg" },
    { ingredientId: "ingredient_mango", quantity: 0.05, unit: "kg" },
    { ingredientId: "ingredient_pepino", quantity: 0.05, unit: "kg" },
    { ingredientId: "ingredient_edamame", quantity: 0.04, unit: "kg" },
    { ingredientId: "ingredient_ponzu", quantity: 0.03, unit: "l" },
  ],
  "veggie-bali": [
    { ingredientId: "ingredient_arroz_sushi", quantity: 0.16, unit: "kg" },
    { ingredientId: "ingredient_tofu", quantity: 0.14, unit: "kg" },
    { ingredientId: "ingredient_pepino", quantity: 0.06, unit: "kg" },
    { ingredientId: "ingredient_edamame", quantity: 0.05, unit: "kg" },
    { ingredientId: "ingredient_ponzu", quantity: 0.03, unit: "l" },
  ],
  "matcha-limon": [
    { ingredientId: "ingredient_matcha", quantity: 0.01, unit: "kg" },
    { ingredientId: "ingredient_limon", quantity: 0.05, unit: "kg" },
  ],
  "agua-coco": [{ ingredientId: "ingredient_agua_coco", quantity: 0.4, unit: "l" }],
  "extra-avocado": [{ ingredientId: "ingredient_aguacate", quantity: 0.08, unit: "kg" }],
};

async function resetOperationalData() {
  await prisma.$transaction([
    prisma.deliveryAdapterLog.deleteMany(),
    prisma.deliveryOrder.deleteMany(),
    prisma.kitchenTicketItem.deleteMany(),
    prisma.kitchenTicket.deleteMany(),
    prisma.printJob.deleteMany(),
    prisma.paymentVerification.deleteMany(),
    prisma.cashMovement.deleteMany(),
    prisma.payment.deleteMany(),
    prisma.orderStatusHistory.deleteMany(),
    prisma.orderItemModifier.deleteMany(),
    prisma.orderItem.deleteMany(),
    prisma.customerReviewIntent.deleteMany(),
    prisma.tableSession.deleteMany(),
    prisma.order.deleteMany(),
    prisma.cashShift.deleteMany(),
    prisma.goodsReceiptItem.deleteMany(),
    prisma.goodsReceipt.deleteMany(),
    prisma.ingredientCostHistory.deleteMany(),
    prisma.purchaseOrderItem.deleteMany(),
    prisma.purchaseOrder.deleteMany(),
    prisma.productionBatchInput.deleteMany(),
    prisma.productionBatchOutput.deleteMany(),
    prisma.productionBatch.deleteMany(),
    prisma.rewardRedemption.deleteMany(),
    prisma.loyaltyTransaction.deleteMany(),
    prisma.loyaltyAccount.deleteMany(),
    prisma.referral.deleteMany(),
    prisma.ambassadorProfile.deleteMany(),
    prisma.customerEvent.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.coupon.deleteMany(),
    prisma.customer.deleteMany(),
    prisma.qrSession.deleteMany(),
    prisma.auditLog.deleteMany(),
    prisma.eventLog.deleteMany(),
    prisma.inventoryMovement.deleteMany({
      where: { reference: { not: "production-local-initial-stock" } },
    }),
  ]);
}

async function main() {
  const tenant = await prisma.tenant.upsert({
    where: { slug: "balibowlhouse" },
    update: { id: tenantId, name: process.env.STORE_NAME ?? "BaliBowlHouse", locale: "es-MX" },
    create: { id: tenantId, name: process.env.STORE_NAME ?? "BaliBowlHouse", slug: "balibowlhouse", locale: "es-MX" },
  });

  const branch = await prisma.branch.upsert({
    where: { id: branchId },
    update: { tenantId: tenant.id, name: process.env.STORE_NAME ?? "BaliBowlHouse Centro", timezone: process.env.STORE_TIMEZONE ?? "America/Mexico_City" },
    create: { id: branchId, tenantId: tenant.id, name: process.env.STORE_NAME ?? "BaliBowlHouse Centro", timezone: process.env.STORE_TIMEZONE ?? "America/Mexico_City", currency: "MXN" },
  });

  await resetOperationalData();

  const roles = await Promise.all(roleNames.map((name) => prisma.role.upsert({
    where: { tenantId_name: { tenantId: tenant.id, name } },
    update: {},
    create: { tenantId: tenant.id, name, description: `Rol production-local ${name}.` },
  })));
  const roleByName = Object.fromEntries(roles.map((role) => [role.name, role]));

  for (const user of users) {
    await prisma.user.upsert({
      where: { id: user.id },
      update: { tenantId: tenant.id, branchId: branch.id, name: user.name, email: user.email, isActive: true },
      create: { id: user.id, tenantId: tenant.id, branchId: branch.id, name: user.name, email: user.email },
    });
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: user.id, roleId: roleByName[user.role].id } },
      update: {},
      create: { userId: user.id, roleId: roleByName[user.role].id },
    });
  }

  await Promise.all([
    prisma.category.upsert({ where: { id: "category_bowls" }, update: { branchId: branch.id, name: "Poke Bowls", sortOrder: 1 }, create: { id: "category_bowls", branchId: branch.id, name: "Poke Bowls", sortOrder: 1 } }),
    prisma.category.upsert({ where: { id: "category_drinks" }, update: { branchId: branch.id, name: "Bebidas", sortOrder: 2 }, create: { id: "category_drinks", branchId: branch.id, name: "Bebidas", sortOrder: 2 } }),
    prisma.category.upsert({ where: { id: "category_extras" }, update: { branchId: branch.id, name: "Extras", sortOrder: 3 }, create: { id: "category_extras", branchId: branch.id, name: "Extras", sortOrder: 3 } }),
  ]);

  await Promise.all([
    prisma.kitchenStation.upsert({ where: { id: kitchenStationId }, update: { branchId: branch.id, name: "Cocina fría", code: "KDS-COLD" }, create: { id: kitchenStationId, branchId: branch.id, name: "Cocina fría", code: "KDS-COLD" } }),
    prisma.beverageStation.upsert({ where: { id: beverageStationId }, update: { branchId: branch.id, name: "Barra de bebidas", code: "BEV-01" }, create: { id: beverageStationId, branchId: branch.id, name: "Barra de bebidas", code: "BEV-01" } }),
    prisma.printer.upsert({ where: { id: printerId }, update: { branchId: branch.id, name: "Impresora Caja Mock", kind: "THERMAL_80MM", endpoint: "mock://cashier", isDefault: true }, create: { id: printerId, branchId: branch.id, name: "Impresora Caja Mock", kind: "THERMAL_80MM", endpoint: "mock://cashier", isDefault: true } }),
    prisma.printTemplate.upsert({ where: { id: customerTicketTemplateId }, update: {}, create: { id: customerTicketTemplateId, name: "Ticket cliente mock", type: "CUSTOMER_TICKET", content: "BALIBOWLHOUSE {{order.total}}" } }),
    prisma.printTemplate.upsert({ where: { id: kitchenTicketTemplateId }, update: {}, create: { id: kitchenTicketTemplateId, name: "Ticket cocina mock", type: "KITCHEN_TICKET", content: "COCINA {{items}}" } }),
    prisma.printTemplate.upsert({ where: { id: beverageTicketTemplateId }, update: {}, create: { id: beverageTicketTemplateId, name: "Ticket barra mock", type: "BEVERAGE_TICKET", content: "BARRA {{items}}" } }),
  ]);

  for (let index = 1; index <= 4; index += 1) {
    const table = await prisma.diningTable.upsert({
      where: { branchId_code: { branchId: branch.id, code: `t${index}` } },
      update: { name: `Mesa ${index}`, isActive: true },
      create: { id: `table_t${index}`, branchId: branch.id, code: `t${index}`, name: `Mesa ${index}`, seats: 2 },
    });
    await prisma.qrSession.upsert({
      where: { token: `qr-${table.code}` },
      update: { tableId: table.id, status: "OPEN" },
      create: { tableId: table.id, token: `qr-${table.code}`, status: "OPEN" },
    });
  }

  for (const product of menu) {
    await prisma.product.upsert({
      where: { id: product.id },
      update: { branchId: branch.id, categoryId: product.category, name: product.name, description: product.description, routeTarget: product.routeTarget, isActive: true },
      create: { id: product.id, branchId: branch.id, categoryId: product.category, name: product.name, description: product.description, sku: `BBH-${product.id.toUpperCase()}`, routeTarget: product.routeTarget },
    });
    await prisma.productVariant.upsert({
      where: { id: `${product.id}_default` },
      update: { price: product.price, isDefault: true, isActive: true },
      create: { id: `${product.id}_default`, productId: product.id, name: "Regular", price: product.price, isDefault: true },
    });
  }

  const location = await prisma.inventoryLocation.upsert({
    where: { id: mainLocationId },
    update: { branchId: branch.id, name: "Almacén principal", type: "MAIN", isActive: true },
    create: { id: mainLocationId, branchId: branch.id, name: "Almacén principal", type: "MAIN" },
  });

  for (const ingredient of ingredients) {
    await prisma.ingredient.upsert({
      where: { id: ingredient.id },
      update: { branchId: branch.id, name: ingredient.name, unit: ingredient.unit, reorderPoint: ingredient.reorderPoint, averageCost: ingredient.cost },
      create: { id: ingredient.id, branchId: branch.id, name: ingredient.name, unit: ingredient.unit, sku: `ING-${ingredient.name.toUpperCase().replace(/\s+/g, "-")}`, reorderPoint: ingredient.reorderPoint, averageCost: ingredient.cost },
    });
    await prisma.stockItem.upsert({
      where: { ingredientId_locationId: { ingredientId: ingredient.id, locationId: location.id } },
      update: { quantity: ingredient.stock },
      create: { ingredientId: ingredient.id, locationId: location.id, quantity: ingredient.stock },
    });
    await prisma.inventoryMovement.upsert({
      where: { id: `production_local_initial_${ingredient.id}` },
      update: { quantity: ingredient.stock, unitCost: ingredient.cost },
      create: {
        id: `production_local_initial_${ingredient.id}`,
        ingredientId: ingredient.id,
        locationId: location.id,
        type: "ADJUSTMENT",
        quantity: ingredient.stock,
        unitCost: ingredient.cost,
        reference: "production-local-initial-stock",
        notes: "Inventario inicial mock claramente marcado para piloto local.",
      },
    });
  }

  for (const product of menu) {
    const recipe = await prisma.recipe.upsert({
      where: { productId: product.id },
      update: { name: `${product.name} receta base`, yieldQty: 1, yieldUnit: "porción" },
      create: { productId: product.id, name: `${product.name} receta base`, yieldQty: 1, yieldUnit: "porción" },
    });
    for (const item of recipeIngredients[product.id] ?? []) {
      await prisma.recipeIngredient.upsert({
        where: { recipeId_ingredientId: { recipeId: recipe.id, ingredientId: item.ingredientId } },
        update: { quantity: item.quantity, unit: item.unit },
        create: { recipeId: recipe.id, ingredientId: item.ingredientId, quantity: item.quantity, unit: item.unit },
      });
    }
  }

  await Promise.all([
    prisma.reward.upsert({ where: { id: "reward_extra_aguacate_mock" }, update: { name: "Extra aguacate", pointsCost: 35, isActive: true }, create: { id: "reward_extra_aguacate_mock", name: "Extra aguacate", description: "Reward mínimo para piloto local.", pointsCost: 35 } }),
    prisma.reward.upsert({ where: { id: "reward_matcha_mock" }, update: { name: "Matcha Limón", pointsCost: 60, isActive: true }, create: { id: "reward_matcha_mock", name: "Matcha Limón", description: "Reward mínimo para bebida.", pointsCost: 60 } }),
  ]);

  console.log("Seed production-local OK: foundation limpia sin pedidos ni ventas falsas.");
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
