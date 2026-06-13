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
const ownerId = "user_owner_mock";
const adminId = "user_admin_mock";
const managerId = "user_manager_mock";
const cashierId = "user_cashier_mock";
const kitchenUserId = "user_kitchen_mock";
const beverageUserId = "user_beverage_mock";
const inventoryUserId = "user_inventory_mock";
const financeUserId = "user_finance_mock";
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
const mainLocationId = "location_main_mock";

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
    (["OWNER", "ADMIN", "MANAGER", "CASHIER", "KITCHEN", "BEVERAGE_STATION", "INVENTORY", "FINANCE"] as const).map((name) =>
      prisma.role.upsert({
        where: { tenantId_name: { tenantId: tenant.id, name } },
        update: {},
        create: { tenantId: tenant.id, name, description: `Rol mock ${name} extensible.` },
      }),
    ),
  );
  const roleByName = Object.fromEntries(roles.map((role) => [role.name, role]));

  const users = await Promise.all([
    prisma.user.upsert({
      where: { id: ownerId },
      update: { tenantId: tenant.id, branchId: branch.id, name: "Oli Owner", email: "owner@balibowlhouse.mock" },
      create: { id: ownerId, tenantId: tenant.id, branchId: branch.id, name: "Oli Owner", email: "owner@balibowlhouse.mock" },
    }),
    prisma.user.upsert({
      where: { id: adminId },
      update: { tenantId: tenant.id, branchId: branch.id, name: "Ana Admin", email: "admin@balibowlhouse.mock" },
      create: { id: adminId, tenantId: tenant.id, branchId: branch.id, name: "Ana Admin", email: "admin@balibowlhouse.mock" },
    }),
    prisma.user.upsert({
      where: { id: managerId },
      update: { tenantId: tenant.id, branchId: branch.id, name: "Mau Manager", email: "manager@balibowlhouse.mock" },
      create: { id: managerId, tenantId: tenant.id, branchId: branch.id, name: "Mau Manager", email: "manager@balibowlhouse.mock" },
    }),
    prisma.user.upsert({
      where: { id: cashierId },
      update: { tenantId: tenant.id, branchId: branch.id, name: "Sofi Caja", email: "caja@balibowlhouse.mock" },
      create: { id: cashierId, tenantId: tenant.id, branchId: branch.id, name: "Sofi Caja", email: "caja@balibowlhouse.mock" },
    }),
    prisma.user.upsert({
      where: { id: kitchenUserId },
      update: { tenantId: tenant.id, branchId: branch.id, name: "Leo Cocina", email: "cocina@balibowlhouse.mock" },
      create: { id: kitchenUserId, tenantId: tenant.id, branchId: branch.id, name: "Leo Cocina", email: "cocina@balibowlhouse.mock" },
    }),
    prisma.user.upsert({
      where: { id: beverageUserId },
      update: { tenantId: tenant.id, branchId: branch.id, name: "Nico Barra", email: "barra@balibowlhouse.mock" },
      create: { id: beverageUserId, tenantId: tenant.id, branchId: branch.id, name: "Nico Barra", email: "barra@balibowlhouse.mock" },
    }),
    prisma.user.upsert({
      where: { id: inventoryUserId },
      update: { tenantId: tenant.id, branchId: branch.id, name: "Iris Inventario", email: "inventario@balibowlhouse.mock" },
      create: { id: inventoryUserId, tenantId: tenant.id, branchId: branch.id, name: "Iris Inventario", email: "inventario@balibowlhouse.mock" },
    }),
    prisma.user.upsert({
      where: { id: financeUserId },
      update: { tenantId: tenant.id, branchId: branch.id, name: "Fede Finanzas", email: "finanzas@balibowlhouse.mock" },
      create: { id: financeUserId, tenantId: tenant.id, branchId: branch.id, name: "Fede Finanzas", email: "finanzas@balibowlhouse.mock" },
    }),
  ]);

  const userRolePairs = [
    [users[0].id, roleByName.OWNER.id],
    [users[1].id, roleByName.ADMIN.id],
    [users[2].id, roleByName.MANAGER.id],
    [users[3].id, roleByName.CASHIER.id],
    [users[4].id, roleByName.KITCHEN.id],
    [users[5].id, roleByName.BEVERAGE_STATION.id],
    [users[6].id, roleByName.INVENTORY.id],
    [users[7].id, roleByName.FINANCE.id],
  ];

  await Promise.all(userRolePairs.map(([userId, roleId]) =>
    prisma.userRole.upsert({
      where: { userId_roleId: { userId, roleId } },
      update: {},
      create: { userId, roleId },
    }),
  ));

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

  await prisma.inventoryLocation.upsert({
    where: { id: mainLocationId },
    update: { branchId: branch.id, name: "Almacén principal", type: "MAIN" },
    create: { id: mainLocationId, branchId: branch.id, name: "Almacén principal", type: "MAIN" },
  });

  const ingredientSeeds = [
    ["ingredient_arroz_sushi", "arroz sushi", "kg", 6, 42, 18],
    ["ingredient_arroz_integral", "arroz integral", "kg", 4, 38, 12],
    ["ingredient_salmon", "salmón", "kg", 2, 320, 3.5],
    ["ingredient_atun", "atún", "kg", 2, 280, 3],
    ["ingredient_tofu", "tofu", "kg", 2, 95, 2.5],
    ["ingredient_mango", "mango", "kg", 1.5, 64, 4],
    ["ingredient_pepino", "pepino", "kg", 2, 28, 5],
    ["ingredient_edamame", "edamame", "kg", 1.5, 110, 4],
    ["ingredient_zanahoria", "zanahoria", "kg", 2, 24, 5],
    ["ingredient_ponzu", "ponzu", "l", 1, 82, 2.5],
    ["ingredient_spicy_mayo", "spicy mayo", "l", 1, 74, 2],
    ["ingredient_matcha", "matcha", "g", 250, 0.42, 420],
    ["ingredient_limon", "limón", "kg", 1, 36, 3],
    ["ingredient_agua_coco", "agua de coco", "l", 2, 29, 5],
    ["ingredient_aguacate", "aguacate", "kg", 1, 86, 0.28],
  ] as const;

  const ingredients = new Map<string, { id: string; name: string; unit: string; reorderPoint: number; unitCost: number; stock: number }>();
  for (const [id, name, unit, reorderPoint, unitCost, stock] of ingredientSeeds) {
    const ingredient = await prisma.ingredient.upsert({
      where: { id },
      update: { branchId: branch.id, name, unit, reorderPoint, averageCost: unitCost },
      create: { id, branchId: branch.id, name, unit, reorderPoint, averageCost: unitCost, sku: `BBH-ING-${id.replace("ingredient_", "").toUpperCase()}` },
    });
    ingredients.set(name, { id: ingredient.id, name, unit, reorderPoint, unitCost, stock });
    await prisma.stockItem.upsert({
      where: { ingredientId_locationId: { ingredientId: ingredient.id, locationId: mainLocationId } },
      update: {},
      create: { ingredientId: ingredient.id, locationId: mainLocationId, quantity: stock },
    });
    await prisma.inventoryMovement.upsert({
      where: { id: `movement_purchase_${id}` },
      update: { quantity: stock, unitCost, reference: "PO-SEED-PHASE-2" },
      create: {
        id: `movement_purchase_${id}`,
        ingredientId: ingredient.id,
        locationId: mainLocationId,
        type: "PURCHASE_RECEIPT",
        quantity: stock,
        unitCost,
        reference: "PO-SEED-PHASE-2",
        notes: "Recepción mock inicial Phase 2.",
      },
    });
  }

  const supplier = await prisma.supplier.upsert({
    where: { id: "supplier_pacifico_mock" },
    update: { branchId: branch.id, name: "Proveedor del Pacífico Mock", category: "Pescados y mariscos", notes: "Proveedor base Phase 4A." },
    create: { id: "supplier_pacifico_mock", branchId: branch.id, name: "Proveedor del Pacífico Mock", phone: "+525500000099", category: "Pescados y mariscos", notes: "Proveedor base Phase 4A." },
  });
  const purchaseOrder = await prisma.purchaseOrder.upsert({
    where: { id: "po_seed_phase_2" },
    update: { supplierId: supplier.id, status: "RECEIVED", estimatedTotal: 1840, actualTotal: 1840, total: 1840, notes: "OC completa seed base." },
    create: { id: "po_seed_phase_2", supplierId: supplier.id, status: "RECEIVED", estimatedTotal: 1840, actualTotal: 1840, total: 1840, notes: "OC completa seed base." },
  });
  const basePurchaseItems: Array<{ id: string; ingredient: { id: string; name: string; unit: string; reorderPoint: number; unitCost: number; stock: number } }> = [];
  for (const name of ["salmón", "atún", "matcha", "aguacate"] as const) {
    const ingredient = ingredients.get(name)!;
    const item = await prisma.purchaseOrderItem.upsert({
      where: { id: `poi_seed_${ingredient.id}` },
      update: { quantity: ingredient.stock, unitCost: ingredient.unitCost },
      create: { id: `poi_seed_${ingredient.id}`, purchaseOrderId: purchaseOrder.id, ingredientId: ingredient.id, quantity: ingredient.stock, unitCost: ingredient.unitCost },
    });
    basePurchaseItems.push({ id: item.id, ingredient });
  }
  const baseReceipt = await prisma.goodsReceipt.upsert({
    where: { id: "receipt_seed_phase_2" },
    update: { notes: "Recepción simple mock de ingredientes clave." },
    create: { id: "receipt_seed_phase_2", purchaseOrderId: purchaseOrder.id, notes: "Recepción simple mock de ingredientes clave." },
  });
  for (const item of basePurchaseItems) {
    await prisma.goodsReceiptItem.upsert({
      where: { id: `gri_seed_${item.id}` },
      update: { quantityReceived: item.ingredient.stock, unitCost: item.ingredient.unitCost },
      create: {
        id: `gri_seed_${item.id}`,
        goodsReceiptId: baseReceipt.id,
        purchaseOrderItemId: item.id,
        quantityReceived: item.ingredient.stock,
        unitCost: item.ingredient.unitCost,
      },
    });
    await prisma.ingredientCostHistory.upsert({
      where: { id: `cost_history_seed_${item.ingredient.id}` },
      update: { previousCost: item.ingredient.unitCost * 0.92, newCost: item.ingredient.unitCost, quantity: item.ingredient.stock, unitCost: item.ingredient.unitCost },
      create: {
        id: `cost_history_seed_${item.ingredient.id}`,
        ingredientId: item.ingredient.id,
        supplierId: supplier.id,
        purchaseOrderId: purchaseOrder.id,
        previousCost: item.ingredient.unitCost * 0.92,
        newCost: item.ingredient.unitCost,
        quantity: item.ingredient.stock,
        unitCost: item.ingredient.unitCost,
      },
    });
  }

  const supplierSeeds = [
    ["supplier_arroz_mock", "Arroces del Valle Mock", "Mina Torres", "+525500000101", "compras@arroces.mock", "Granos"],
    ["supplier_verde_mock", "Huerto Verde Mock", "Pau Ríos", "+525500000102", "ventas@huertoverde.mock", "Vegetales"],
    ["supplier_bebidas_mock", "Bebidas Tropicales Mock", "Nico Sol", "+525500000103", "hola@bebidastropicales.mock", "Bebidas"],
    ["supplier_salsas_mock", "Salsas Casa Bali Mock", "Rafa Limón", "+525500000104", "salsas@casabali.mock", "Preparaciones"],
    ["supplier_matcha_mock", "Matcha Norte Mock", "Ken Sato", "+525500000105", "matcha@norte.mock", "Tés"],
    ["supplier_empaque_mock", "Empaque Eco Mock", "Lia Soto", "+525500000106", "eco@empaque.mock", "Empaque"],
    ["supplier_lacteos_mock", "Cremas y Mayos Mock", "Fer Luna", "+525500000107", "ventas@cremas.mock", "Salsas"],
    ["supplier_fruta_mock", "Fruta del Mercado Mock", "Ana Mercado", "+525500000108", "fruta@mercado.mock", "Frutas"],
    ["supplier_import_mock", "Importadora Nikkei Mock", "Mika Tanaka", "+525500000109", "nikkei@import.mock", "Importados"],
  ] as const;
  const extraSuppliers = new Map<string, string>();
  for (const [id, name, contact, phone, email, category] of supplierSeeds) {
    const created = await prisma.supplier.upsert({
      where: { id },
      update: { branchId: branch.id, name, contact, phone, email, category, notes: `Proveedor histórico ${category}.`, isActive: true },
      create: { id, branchId: branch.id, name, contact, phone, email, category, notes: `Proveedor histórico ${category}.`, isActive: true },
    });
    extraSuppliers.set(id, created.id);
  }

  const historicalOrders = [
    { id: "po_hist_arroz_complete", supplierId: "supplier_arroz_mock", status: "RECEIVED", ingredient: "arroz sushi", qty: 10, unitCost: 44, received: 10, previous: 40, daysAgo: 22 },
    { id: "po_hist_salmon_partial", supplierId: "supplier_pacifico_mock", status: "PARTIAL", ingredient: "salmón", qty: 5, unitCost: 370, received: 2.5, previous: 320, daysAgo: 12 },
    { id: "po_hist_matcha_complete", supplierId: "supplier_matcha_mock", status: "RECEIVED", ingredient: "matcha", qty: 500, unitCost: 0.49, received: 500, previous: 0.42, daysAgo: 8 },
    { id: "po_hist_aguacate_sent", supplierId: "supplier_fruta_mock", status: "SENT", ingredient: "aguacate", qty: 6, unitCost: 99, received: 0, previous: 86, daysAgo: 2 },
    { id: "po_hist_coco_draft", supplierId: "supplier_bebidas_mock", status: "DRAFT", ingredient: "agua de coco", qty: 20, unitCost: 31, received: 0, previous: 29, daysAgo: 1 },
  ] as const;
  for (const orderSeed of historicalOrders) {
    const ingredient = ingredients.get(orderSeed.ingredient)!;
    const expectedAt = new Date(Date.now() - orderSeed.daysAgo * 86_400_000);
    const estimatedTotal = orderSeed.qty * orderSeed.unitCost;
    const actualTotal = orderSeed.received * orderSeed.unitCost;
    const po = await prisma.purchaseOrder.upsert({
      where: { id: orderSeed.id },
      update: {
        supplierId: extraSuppliers.get(orderSeed.supplierId) ?? orderSeed.supplierId,
        status: orderSeed.status,
        expectedAt,
        estimatedTotal,
        actualTotal,
        total: actualTotal || estimatedTotal,
        notes: `OC histórica ${orderSeed.status}.`,
      },
      create: {
        id: orderSeed.id,
        supplierId: extraSuppliers.get(orderSeed.supplierId) ?? orderSeed.supplierId,
        status: orderSeed.status,
        expectedAt,
        estimatedTotal,
        actualTotal,
        total: actualTotal || estimatedTotal,
        notes: `OC histórica ${orderSeed.status}.`,
      },
    });
    const poi = await prisma.purchaseOrderItem.upsert({
      where: { id: `poi_${orderSeed.id}` },
      update: { ingredientId: ingredient.id, quantity: orderSeed.qty, unitCost: orderSeed.unitCost },
      create: { id: `poi_${orderSeed.id}`, purchaseOrderId: po.id, ingredientId: ingredient.id, quantity: orderSeed.qty, unitCost: orderSeed.unitCost },
    });
    if (orderSeed.received > 0) {
      const receipt = await prisma.goodsReceipt.upsert({
        where: { id: `receipt_${orderSeed.id}` },
        update: { notes: `Recepción ${orderSeed.status.toLowerCase()} histórica.` },
        create: { id: `receipt_${orderSeed.id}`, purchaseOrderId: po.id, notes: `Recepción ${orderSeed.status.toLowerCase()} histórica.` },
      });
      await prisma.goodsReceiptItem.upsert({
        where: { id: `gri_${orderSeed.id}` },
        update: { quantityReceived: orderSeed.received, quantityMissing: orderSeed.qty - orderSeed.received, unitCost: orderSeed.unitCost },
        create: {
          id: `gri_${orderSeed.id}`,
          goodsReceiptId: receipt.id,
          purchaseOrderItemId: poi.id,
          quantityReceived: orderSeed.received,
          quantityMissing: orderSeed.qty - orderSeed.received,
          unitCost: orderSeed.unitCost,
        },
      });
      await prisma.ingredientCostHistory.upsert({
        where: { id: `cost_history_${orderSeed.id}` },
        update: { previousCost: orderSeed.previous, newCost: orderSeed.unitCost, quantity: orderSeed.received, unitCost: orderSeed.unitCost },
        create: {
          id: `cost_history_${orderSeed.id}`,
          ingredientId: ingredient.id,
          supplierId: po.supplierId,
          purchaseOrderId: po.id,
          previousCost: orderSeed.previous,
          newCost: orderSeed.unitCost,
          quantity: orderSeed.received,
          unitCost: orderSeed.unitCost,
        },
      });
    }
  }

  const productionBatch = await prisma.productionBatch.upsert({
    where: { id: "production_batch_ponzu_seed" },
    update: { status: "COMPLETED", producedQty: 2, producedUnit: "l" },
    create: {
      id: "production_batch_ponzu_seed",
      branchId: branch.id,
      batchCode: "PROD-PONZU-001",
      status: "COMPLETED",
      producedQty: 2,
      producedUnit: "l",
      completedAt: new Date(),
    },
  });
  await prisma.productionBatchInput.upsert({
    where: { id: "production_input_limon_seed" },
    update: { quantity: 0.6 },
    create: { id: "production_input_limon_seed", productionBatchId: productionBatch.id, ingredientId: ingredients.get("limón")!.id, quantity: 0.6 },
  });
  await prisma.productionBatchOutput.upsert({
    where: { id: "production_output_ponzu_seed" },
    update: { quantity: 2 },
    create: { id: "production_output_ponzu_seed", productionBatchId: productionBatch.id, ingredientId: ingredients.get("ponzu")!.id, quantity: 2 },
  });
  await Promise.all([
    prisma.inventoryMovement.upsert({
      where: { id: "movement_production_limon_seed" },
      update: { quantity: -0.6 },
      create: {
        id: "movement_production_limon_seed",
        ingredientId: ingredients.get("limón")!.id,
        locationId: mainLocationId,
        type: "PRODUCTION_CONSUMPTION",
        quantity: -0.6,
        unitCost: ingredients.get("limón")!.unitCost,
        reference: productionBatch.batchCode,
        notes: "Input mock para producción de ponzu.",
      },
    }),
    prisma.inventoryMovement.upsert({
      where: { id: "movement_production_ponzu_seed" },
      update: { quantity: 2 },
      create: {
        id: "movement_production_ponzu_seed",
        ingredientId: ingredients.get("ponzu")!.id,
        locationId: mainLocationId,
        type: "PRODUCTION_OUTPUT",
        quantity: 2,
        unitCost: ingredients.get("ponzu")!.unitCost,
        reference: productionBatch.batchCode,
        notes: "Output mock de producción.",
      },
    }),
    prisma.inventoryMovement.upsert({
      where: { id: "movement_waste_mango_seed" },
      update: { quantity: -0.2 },
      create: {
        id: "movement_waste_mango_seed",
        ingredientId: ingredients.get("mango")!.id,
        locationId: mainLocationId,
        type: "WASTE",
        quantity: -0.2,
        unitCost: ingredients.get("mango")!.unitCost,
        reference: "MERMA-SEED-PHASE-2",
        notes: "Merma mock por preparación.",
      },
    }),
    prisma.inventoryMovement.upsert({
      where: { id: "movement_adjustment_aguacate_seed" },
      update: { quantity: -0.08 },
      create: {
        id: "movement_adjustment_aguacate_seed",
        ingredientId: ingredients.get("aguacate")!.id,
        locationId: mainLocationId,
        type: "ADJUSTMENT",
        quantity: -0.08,
        unitCost: ingredients.get("aguacate")!.unitCost,
        reference: "AJUSTE-SEED-PHASE-2",
        notes: "Ajuste manual mock para dejar alerta crítica visible.",
      },
    }),
  ]);

  const recipeSeeds = [
    ["bali-bowl-salmon", "Receta Bali Bowl Salmón", "bowl", [["arroz sushi", 0.18], ["salmón", 0.12], ["mango", 0.05], ["pepino", 0.05], ["edamame", 0.04], ["ponzu", 0.03]]],
    ["tropical-tuna", "Receta Tropical Tuna Bowl", "bowl", [["arroz sushi", 0.18], ["atún", 0.12], ["mango", 0.06], ["pepino", 0.04], ["spicy mayo", 0.03]]],
    ["veggie-bali", "Receta Veggie Bali Bowl", "bowl", [["arroz integral", 0.18], ["tofu", 0.12], ["edamame", 0.06], ["pepino", 0.05], ["zanahoria", 0.05], ["ponzu", 0.03]]],
    ["matcha-limon", "Receta Matcha Limón", "vaso", [["matcha", 8], ["limón", 0.05]]],
    ["agua-coco", "Receta Agua de Coco", "vaso", [["agua de coco", 0.35], ["limón", 0.02]]],
    ["extra-avocado", "Receta Extra Aguacate", "porción", [["aguacate", 0.08]]],
  ] as const;

  const latestCostSnapshot = await prisma.costSnapshot.upsert({
    where: { id: "cost_snapshot_phase_2" },
    update: { branchId: branch.id, name: "Costeo Phase 2" },
    create: { id: "cost_snapshot_phase_2", branchId: branch.id, name: "Costeo Phase 2", notes: "Costeo estimado a partir de recetas mock persistidas." },
  });

  for (const [productId, recipeName, yieldUnit, recipeIngredients] of recipeSeeds) {
    const recipe = await prisma.recipe.upsert({
      where: { productId },
      update: { name: recipeName, yieldQty: 1, yieldUnit },
      create: { productId, name: recipeName, yieldQty: 1, yieldUnit },
    });
    let ingredientCost = 0;
    for (const [ingredientName, quantity] of recipeIngredients) {
      const ingredient = ingredients.get(ingredientName)!;
      const wasteFactor = 0.03;
      ingredientCost += quantity * ingredient.unitCost * (1 + wasteFactor);
      await prisma.recipeIngredient.upsert({
        where: { recipeId_ingredientId: { recipeId: recipe.id, ingredientId: ingredient.id } },
        update: { quantity, unit: ingredient.unit, wasteFactor },
        create: { recipeId: recipe.id, ingredientId: ingredient.id, quantity, unit: ingredient.unit, wasteFactor },
      });
    }
    const product = products.find((item) => item.id === productId)!;
    const laborCost = product.categoryId === drinksCategory.id ? 6 : 18;
    const packagingCost = product.categoryId === drinksCategory.id ? 5 : 12;
    const totalCost = ingredientCost + laborCost + packagingCost;
    await prisma.productCost.upsert({
      where: { costSnapshotId_productId: { costSnapshotId: latestCostSnapshot.id, productId } },
      update: {
        ingredientCost,
        laborCost,
        packagingCost,
        totalCost,
        targetPrice: product.price,
        marginPercent: ((product.price - totalCost) / product.price) * 100,
      },
      create: {
        costSnapshotId: latestCostSnapshot.id,
        productId,
        ingredientCost,
        laborCost,
        packagingCost,
        totalCost,
        targetPrice: product.price,
        marginPercent: ((product.price - totalCost) / product.price) * 100,
        metadata: { phase: "2", source: "seed" },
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
      ["table_t4", "t4", "Mesa 4"],
    ].map(([id, code, name]) =>
      prisma.diningTable.upsert({
        where: { id },
        update: { branchId: branch.id, code, name },
        create: { id, branchId: branch.id, code, name, seats: 2 },
      }),
    ),
  );

  await Promise.all(
    tables.map((table) =>
      prisma.qrSession.upsert({
        where: { token: `qr-${table.code}` },
        update: { tableId: table.id, status: "OPEN" },
        create: { tableId: table.id, token: `qr-${table.code}`, status: "OPEN" },
      }),
    ),
  );

  const customer = await prisma.customer.upsert({
    where: { phone: "+525500000001" },
    update: { name: "Ana Valeria", source: "QR", email: "ana.mock@example.com" },
    create: {
      name: "Ana Valeria",
      phone: "+525500000001",
      email: "ana.mock@example.com",
      source: "QR",
      loyaltyAccount: { create: { points: 120, tier: "CLUB_BALI" } },
    },
  });
  const [mariana, rodrigo, luisa] = await Promise.all([
    prisma.customer.upsert({
      where: { phone: "+525512345678" },
      update: { name: "Mariana Club", email: "mariana.club@example.com", source: "POS" },
      create: { name: "Mariana Club", phone: "+525512345678", email: "mariana.club@example.com", source: "POS" },
    }),
    prisma.customer.upsert({
      where: { phone: "+525576543210" },
      update: { name: "Rodrigo Embajador", email: "rodrigo.bali@example.com", source: "REFERRAL" },
      create: { name: "Rodrigo Embajador", phone: "+525576543210", email: "rodrigo.bali@example.com", source: "REFERRAL" },
    }),
    prisma.customer.upsert({
      where: { phone: "+525500002222" },
      update: { name: "Luisa Dormida", email: "luisa.mock@example.com", source: "QR" },
      create: { name: "Luisa Dormida", phone: "+525500002222", email: "luisa.mock@example.com", source: "QR" },
    }),
  ]);

  await Promise.all([
    prisma.loyaltyAccount.upsert({
      where: { customerId: customer.id },
      update: { points: 120, tier: "CLUB_BALI" },
      create: { customerId: customer.id, points: 120, tier: "CLUB_BALI" },
    }),
    prisma.loyaltyAccount.upsert({
      where: { customerId: mariana.id },
      update: { points: 74, tier: "CLUB" },
      create: { customerId: mariana.id, points: 74, tier: "CLUB" },
    }),
    prisma.loyaltyAccount.upsert({
      where: { customerId: rodrigo.id },
      update: { points: 210, tier: "VIP" },
      create: { customerId: rodrigo.id, points: 210, tier: "VIP" },
    }),
    prisma.loyaltyAccount.upsert({
      where: { customerId: luisa.id },
      update: { points: 18, tier: "CLUB" },
      create: { customerId: luisa.id, points: 18, tier: "CLUB" },
    }),
  ]);

  const rewards = await Promise.all([
    prisma.reward.upsert({
      where: { id: "reward_extra_aguacate_mock" },
      update: { name: "Extra aguacate", pointsCost: 35, isActive: true },
      create: { id: "reward_extra_aguacate_mock", name: "Extra aguacate", description: "Canje mock para toppings.", pointsCost: 35 },
    }),
    prisma.reward.upsert({
      where: { id: "reward_birthday_mock" },
      update: { name: "Bebida cumpleañera", pointsCost: 60, isActive: true },
      create: { id: "reward_birthday_mock", name: "Bebida cumpleañera", description: "Bebida mock de Club Bali.", pointsCost: 60 },
    }),
    prisma.reward.upsert({
      where: { id: "reward_bowl_upgrade_mock" },
      update: { name: "Upgrade bowl", pointsCost: 90, isActive: true },
      create: { id: "reward_bowl_upgrade_mock", name: "Upgrade bowl", description: "Upgrade mock para bowls.", pointsCost: 90 },
    }),
  ]);

  const reviewCampaign = await prisma.reviewCampaign.upsert({
    where: { id: "review_campaign_google_mock" },
    update: { branchId: branch.id, name: "Primera reseña Google Mock", isActive: true },
    create: {
      id: "review_campaign_google_mock",
      branchId: branch.id,
      name: "Primera reseña Google Mock",
      channel: "GOOGLE",
      qrSlug: "club-bali-review-mock",
      isActive: true,
    },
  });
  await prisma.reviewReward.upsert({
    where: { id: "review_reward_first_review_points" },
    update: { reviewCampaignId: reviewCampaign.id, rewardId: rewards[0].id, points: 25, onlyFirstReview: true, requiresApproval: true },
    create: { id: "review_reward_first_review_points", reviewCampaignId: reviewCampaign.id, rewardId: rewards[0].id, points: 25 },
  });

  await Promise.all([
    prisma.referral.upsert({
      where: { id: "referral_rodrigo_ana" },
      update: { status: "COMPLETED" },
      create: { id: "referral_rodrigo_ana", referrerCustomerId: rodrigo.id, referredCustomerId: customer.id, status: "COMPLETED" },
    }),
    prisma.referral.upsert({
      where: { id: "referral_rodrigo_mariana" },
      update: { status: "COMPLETED" },
      create: { id: "referral_rodrigo_mariana", referrerCustomerId: rodrigo.id, referredCustomerId: mariana.id, status: "COMPLETED" },
    }),
    prisma.ambassadorProfile.upsert({
      where: { customerId: rodrigo.id },
      update: { status: "ACTIVE" },
      create: { customerId: rodrigo.id, code: "BALI-RODRIGO", status: "ACTIVE" },
    }),
  ]);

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
    update: {
      branchId: branch.id,
      openedById: cashierId,
      closedById: null,
      openingAmount: 1500,
      expectedAmount: null,
      countedAmount: null,
      varianceAmount: null,
      closedAt: null,
      notes: "Apertura persistida para validar Phase 4B.",
    },
    create: {
      id: cashShiftId,
      branchId: branch.id,
      openedById: cashierId,
      openingAmount: 1500,
      notes: "Apertura persistida para validar Phase 4B.",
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

  const [cashPayment, pendingSpeiPayment] = await Promise.all([
    prisma.payment.upsert({
      where: { id: `${order.id}_payment_cash_mock` },
      update: { status: "VERIFIED", amount: 340 },
      create: {
        id: `${order.id}_payment_cash_mock`,
        orderId: order.id,
        method: "CASH",
        status: "VERIFIED",
        amount: 340,
        reference: "EFECTIVO-SEED-4B",
      },
    }),
    prisma.payment.upsert({
      where: { id: `${order.id}_payment_spei_pending_mock` },
      update: { status: "MANUAL_REVIEW", amount: 420, reference: "SPEI-PEND-4B" },
      create: {
        id: `${order.id}_payment_spei_pending_mock`,
        orderId: order.id,
        method: "SPEI_TRANSFER",
        status: "MANUAL_REVIEW",
        amount: 420,
        reference: "SPEI-PEND-4B",
      },
    }),
    prisma.payment.upsert({
      where: { id: `${order.id}_payment_mp_mock` },
      update: { status: "VERIFIED", amount: 460, reference: "MP-MOCK-4B" },
      create: {
        id: `${order.id}_payment_mp_mock`,
        orderId: order.id,
        method: "MERCADO_PAGO",
        status: "VERIFIED",
        amount: 460,
        reference: "MP-MOCK-4B",
      },
    }),
  ]).then(([cash, spei]) => [cash, spei] as const);

  await prisma.paymentVerification.upsert({
    where: { paymentId: pendingSpeiPayment.id },
    update: { status: "MANUAL_REVIEW", verifiedAt: null, verifierId: cashierId, notes: "Pendiente de conciliación Phase 4B." },
    create: {
      paymentId: pendingSpeiPayment.id,
      verifierId: cashierId,
      status: "MANUAL_REVIEW",
      notes: "Pendiente de conciliación Phase 4B.",
    },
  });

  await Promise.all([
    prisma.cashMovement.upsert({
      where: { id: `${cashShiftId}_sale_cash_seed_4b` },
      update: { amount: 340, paymentId: cashPayment.id },
      create: {
        id: `${cashShiftId}_sale_cash_seed_4b`,
        cashShiftId,
        userId: cashierId,
        paymentId: cashPayment.id,
        type: "SALE_CASH",
        amount: 340,
        notes: "Venta efectivo seed Phase 4B.",
      },
    }),
    prisma.cashMovement.upsert({
      where: { id: `${cashShiftId}_cash_out_seed_4b` },
      update: { amount: 120 },
      create: {
        id: `${cashShiftId}_cash_out_seed_4b`,
        cashShiftId,
        userId: cashierId,
        type: "CASH_OUT",
        amount: 120,
        notes: "Retiro mock para caja chica.",
      },
    }),
    prisma.cashMovement.upsert({
      where: { id: `${cashShiftId}_cash_in_seed_4b` },
      update: { amount: 80 },
      create: {
        id: `${cashShiftId}_cash_in_seed_4b`,
        cashShiftId,
        userId: managerId,
        type: "CASH_IN",
        amount: 80,
        notes: "Ingreso manual mock.",
      },
    }),
  ]);

  const customerLoyalty = await prisma.loyaltyAccount.findUniqueOrThrow({ where: { customerId: customer.id } });
  const marianaLoyalty = await prisma.loyaltyAccount.findUniqueOrThrow({ where: { customerId: mariana.id } });
  const rodrigoLoyalty = await prisma.loyaltyAccount.findUniqueOrThrow({ where: { customerId: rodrigo.id } });
  await Promise.all([
    prisma.loyaltyTransaction.upsert({
      where: { id: "loyalty_tx_seed_order_ana" },
      update: { points: 26, reason: "Compra POS seed", reference: `ORDER:${order.id}` },
      create: { id: "loyalty_tx_seed_order_ana", loyaltyAccountId: customerLoyalty.id, type: "EARNED", points: 26, reason: "Compra POS seed", reference: `ORDER:${order.id}` },
    }),
    prisma.loyaltyTransaction.upsert({
      where: { id: "loyalty_tx_seed_review_ana" },
      update: { points: 25, reason: "Primera reseña validada", reference: "REVIEW:review_intent_seed_rewarded" },
      create: { id: "loyalty_tx_seed_review_ana", loyaltyAccountId: customerLoyalty.id, type: "EARNED", points: 25, reason: "Primera reseña validada", reference: "REVIEW:review_intent_seed_rewarded" },
    }),
    prisma.loyaltyTransaction.upsert({
      where: { id: "loyalty_tx_seed_mariana_purchase" },
      update: { points: 18, reason: "Compra POS mock", reference: "ORDER:mock-mariana" },
      create: { id: "loyalty_tx_seed_mariana_purchase", loyaltyAccountId: marianaLoyalty.id, type: "EARNED", points: 18, reason: "Compra POS mock", reference: "ORDER:mock-mariana" },
    }),
    prisma.loyaltyTransaction.upsert({
      where: { id: "loyalty_tx_seed_rodrigo_referral" },
      update: { points: 30, reason: "Referido mock completado", reference: "REFERRAL:referral_rodrigo_ana" },
      create: { id: "loyalty_tx_seed_rodrigo_referral", loyaltyAccountId: rodrigoLoyalty.id, type: "EARNED", points: 30, reason: "Referido mock completado", reference: "REFERRAL:referral_rodrigo_ana" },
    }),
  ]);

  await Promise.all([
    prisma.customerReviewIntent.upsert({
      where: { id: "review_intent_seed_order" },
      update: { customerId: customer.id, orderId: order.id, status: "MANUAL_REVIEW" },
      create: {
        id: "review_intent_seed_order",
        reviewCampaignId: reviewCampaign.id,
        customerId: customer.id,
        orderId: order.id,
        status: "MANUAL_REVIEW",
        reviewUrl: "/reviews?intent=review_intent_seed_order",
      },
    }),
    prisma.customerReviewIntent.upsert({
      where: { id: "review_intent_seed_rewarded" },
      update: { customerId: customer.id, status: "REWARDED", approvedAt: new Date(), rewardedAt: new Date() },
      create: {
        id: "review_intent_seed_rewarded",
        reviewCampaignId: reviewCampaign.id,
        customerId: customer.id,
        status: "REWARDED",
        reviewUrl: "/reviews?intent=review_intent_seed_rewarded",
        approvedAt: new Date(),
        rewardedAt: new Date(),
      },
    }),
    prisma.customerReviewIntent.upsert({
      where: { id: "review_intent_seed_mariana" },
      update: { customerId: mariana.id, status: "MANUAL_REVIEW" },
      create: {
        id: "review_intent_seed_mariana",
        reviewCampaignId: reviewCampaign.id,
        customerId: mariana.id,
        status: "MANUAL_REVIEW",
        reviewUrl: "/reviews?intent=review_intent_seed_mariana",
      },
    }),
  ]);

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
        loyaltyQrUrl: `/club?customer=${customer.id}`,
        reviewQrUrl: "/reviews?intent=review_intent_seed_order",
        loyaltyPointsEarned: 26,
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

  await Promise.all([
    prisma.auditLog.upsert({
      where: { id: "audit_seed_phase_1c_order" },
      update: {
        tenantId: tenant.id,
        branchId: branch.id,
        userId: cashierId,
        after: { orderId: order.id, total: 268, tickets: 2 },
        metadata: { source: "prisma-seed", phase: "1C", module: "POS" },
      },
      create: {
        id: "audit_seed_phase_1c_order",
        tenantId: tenant.id,
        branchId: branch.id,
        userId: cashierId,
        action: "PHASE_1C_DEV_SEED",
        entityName: "Order",
        entityId: order.id,
        after: { orderId: order.id, total: 268, tickets: 2 },
        metadata: { source: "prisma-seed", phase: "1C", module: "POS" },
      },
    }),
    prisma.auditLog.upsert({
      where: { id: "audit_seed_phase_4b_pending_spei" },
      update: {
        tenantId: tenant.id,
        branchId: branch.id,
        userId: financeUserId,
        after: { paymentId: pendingSpeiPayment.id, status: "MANUAL_REVIEW", amount: 420 },
        metadata: { source: "prisma-seed", phase: "4B", module: "FINANCE" },
      },
      create: {
        id: "audit_seed_phase_4b_pending_spei",
        tenantId: tenant.id,
        branchId: branch.id,
        userId: financeUserId,
        action: "SPEI_MANUAL_REVIEW_CREATED",
        entityName: "PaymentVerification",
        entityId: pendingSpeiPayment.id,
        after: { paymentId: pendingSpeiPayment.id, status: "MANUAL_REVIEW", amount: 420 },
        metadata: { source: "prisma-seed", phase: "4B", module: "FINANCE" },
      },
    }),
    prisma.auditLog.upsert({
      where: { id: "audit_seed_phase_4b_cash_shift" },
      update: {
        tenantId: tenant.id,
        branchId: branch.id,
        userId: managerId,
        after: { cashShiftId, cashIn: 80, cashOut: 120 },
        metadata: { source: "prisma-seed", phase: "4B", module: "CASH_SHIFT" },
      },
      create: {
        id: "audit_seed_phase_4b_cash_shift",
        tenantId: tenant.id,
        branchId: branch.id,
        userId: managerId,
        action: "CASH_MOVEMENTS_SEEDED",
        entityName: "CashShift",
        entityId: cashShiftId,
        after: { cashShiftId, cashIn: 80, cashOut: 120 },
        metadata: { source: "prisma-seed", phase: "4B", module: "CASH_SHIFT" },
      },
    }),
  ]);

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

  console.log("Seed Phase 5B OK: roles, caja, SPEI, auditoría, mesas QR, proveedores, compras, costos e inventario persistidos.");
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
