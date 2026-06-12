"use server";

import { revalidatePath } from "next/cache";
import { getPrisma } from "@/lib/prisma/client";

export type InventoryHealth = "OK" | "LOW" | "CRITICAL";

export type InventoryIngredientRow = {
  id: string;
  name: string;
  unit: string;
  stock: number;
  reorderPoint: number;
  status: InventoryHealth;
  lastUnitCost: number;
};

export type InventoryMovementRow = {
  id: string;
  ingredientName: string;
  type: string;
  quantity: number;
  unit: string;
  unitCost: number | null;
  reference: string | null;
  notes: string | null;
  createdAt: string;
};

export type RecipeCostRow = {
  productId: string;
  productName: string;
  price: number;
  ingredientCost: number;
  totalCost: number;
  marginPercent: number;
  ingredients: Array<{
    ingredientName: string;
    quantity: number;
    unit: string;
    unitCost: number;
    extendedCost: number;
    wasteFactor: number;
  }>;
};

export type InventorySnapshot = {
  connected: boolean;
  ingredients: InventoryIngredientRow[];
  movements: InventoryMovementRow[];
  recipes: RecipeCostRow[];
  alerts: InventoryIngredientRow[];
  recentProduction: Array<{ id: string; batchCode: string; status: string; producedQty: number; producedUnit: string; createdAt: string }>;
};

const branchId = "branch_balibowlhouse_centro";
const mainLocationId = "location_main_mock";

function decimalToNumber(value: unknown) {
  return Number(value ?? 0);
}

function inventoryStatus(stock: number, reorderPoint: number): InventoryHealth {
  if (stock <= reorderPoint * 0.35) return "CRITICAL";
  if (stock <= reorderPoint) return "LOW";
  return "OK";
}

export async function loadInventorySnapshot(): Promise<InventorySnapshot> {
  try {
    const prisma = getPrisma();
    const [ingredients, movements, recipes, productionBatches] = await Promise.all([
      prisma.ingredient.findMany({
        where: { branchId },
        orderBy: { name: "asc" },
        include: { stockItems: { include: { location: true } }, inventoryMovements: { orderBy: { createdAt: "desc" }, take: 1 } },
      }),
      prisma.inventoryMovement.findMany({
        orderBy: { createdAt: "desc" },
        take: 30,
        include: { ingredient: true },
      }),
      prisma.recipe.findMany({
        include: {
          product: { include: { variants: true, productCosts: { include: { snapshot: true }, orderBy: { snapshot: { snapshotAt: "desc" } }, take: 1 } } },
          ingredients: { include: { ingredient: { include: { inventoryMovements: { orderBy: { createdAt: "desc" }, take: 1 } } } } },
        },
        orderBy: { name: "asc" },
      }),
      prisma.productionBatch.findMany({ where: { branchId }, orderBy: { createdAt: "desc" }, take: 5 }),
    ]);

    const ingredientRows = ingredients.map((ingredient) => {
      const stock = ingredient.stockItems.reduce((total, item) => total + decimalToNumber(item.quantity), 0);
      const reorderPoint = decimalToNumber(ingredient.reorderPoint);
      const lastUnitCost = decimalToNumber(ingredient.inventoryMovements[0]?.unitCost);
      return {
        id: ingredient.id,
        name: ingredient.name,
        unit: ingredient.unit,
        stock,
        reorderPoint,
        status: inventoryStatus(stock, reorderPoint),
        lastUnitCost,
      };
    });

    const recipeRows = recipes.map((recipe) => {
      const latestCost = recipe.product.productCosts[0];
      const price = decimalToNumber(recipe.product.variants.find((variant) => variant.isDefault)?.price ?? recipe.product.variants[0]?.price);
      const ingredientsCost = recipe.ingredients.map((item) => {
        const unitCost = decimalToNumber(item.ingredient.inventoryMovements[0]?.unitCost);
        const quantity = decimalToNumber(item.quantity);
        const wasteFactor = decimalToNumber(item.wasteFactor);
        return {
          ingredientName: item.ingredient.name,
          quantity,
          unit: item.unit,
          unitCost,
          extendedCost: quantity * unitCost * (1 + wasteFactor),
          wasteFactor,
        };
      });
      const ingredientCost = latestCost ? decimalToNumber(latestCost.ingredientCost) : ingredientsCost.reduce((total, item) => total + item.extendedCost, 0);
      const totalCost = latestCost ? decimalToNumber(latestCost.totalCost) : ingredientCost;
      const marginPercent = price > 0 ? ((price - totalCost) / price) * 100 : 0;
      return {
        productId: recipe.productId,
        productName: recipe.product.name,
        price,
        ingredientCost,
        totalCost,
        marginPercent,
        ingredients: ingredientsCost,
      };
    });

    return {
      connected: true,
      ingredients: ingredientRows,
      movements: movements.map((movement) => ({
        id: movement.id,
        ingredientName: movement.ingredient.name,
        type: movement.type,
        quantity: decimalToNumber(movement.quantity),
        unit: movement.ingredient.unit,
        unitCost: movement.unitCost === null ? null : decimalToNumber(movement.unitCost),
        reference: movement.reference,
        notes: movement.notes,
        createdAt: movement.createdAt.toISOString(),
      })),
      recipes: recipeRows,
      alerts: ingredientRows.filter((ingredient) => ingredient.status !== "OK"),
      recentProduction: productionBatches.map((batch) => ({
        id: batch.id,
        batchCode: batch.batchCode,
        status: batch.status,
        producedQty: decimalToNumber(batch.producedQty),
        producedUnit: batch.producedUnit,
        createdAt: batch.createdAt.toISOString(),
      })),
    };
  } catch {
    return { connected: false, ingredients: [], movements: [], recipes: [], alerts: [], recentProduction: [] };
  }
}

async function ensureStockItem(ingredientId: string, locationId: string) {
  const prisma = getPrisma();
  return prisma.stockItem.upsert({
    where: { ingredientId_locationId: { ingredientId, locationId } },
    update: {},
    create: { ingredientId, locationId, quantity: 0 },
  });
}

async function ensureBuilderRecipe(productId: string) {
  const prisma = getPrisma();
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || !productId.startsWith("builder-")) return null;
  const existing = await prisma.recipe.findUnique({ where: { productId } });
  if (existing) return existing;

  const normalized = productId.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const ingredientNames = [
    ["arroz sushi", "arroz_sushi", 0.18],
    ["arroz integral", "arroz_integral", 0.18],
    ["salmón", "salmon", 0.12],
    ["atún", "atun", 0.12],
    ["tofu", "tofu", 0.12],
    ["mango", "mango", 0.05],
    ["pepino", "pepino", 0.05],
    ["edamame", "edamame", 0.04],
    ["ponzu", "ponzu", 0.03],
    ["spicy mayo", "spicy-mayo", 0.03],
  ] as const;

  const matches = ingredientNames.filter(([, token]) => normalized.includes(token));
  const selected = matches.length > 0 ? matches : ingredientNames.slice(0, 4);
  return prisma.recipe.create({
    data: {
      productId,
      name: "Receta Bowl Builder mock",
      yieldQty: 1,
      yieldUnit: "bowl",
      ingredients: {
        create: await Promise.all(
          selected.map(async ([name, , quantity]) => {
            const ingredient = await prisma.ingredient.findFirstOrThrow({ where: { branchId, name: { equals: name, mode: "insensitive" } } });
            return { ingredientId: ingredient.id, quantity, unit: ingredient.unit, wasteFactor: 0.03 };
          }),
        ),
      },
    },
  });
}

export async function consumeInventoryForPaidOrder(orderId: string): Promise<{ consumed: boolean; message: string }> {
  const prisma = getPrisma();
  const reference = `${orderId}:SALE_CONSUMPTION`;
  const existing = await prisma.inventoryMovement.findFirst({ where: { reference, type: "SALE_CONSUMPTION" } });
  if (existing) return { consumed: false, message: "Inventario ya descontado para esta orden." };

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { payments: true, items: { include: { product: { include: { recipe: { include: { ingredients: true } } } } } } },
  });
  if (!order) return { consumed: false, message: "Orden no encontrada para consumo." };
  const paid = order.payments.some((payment) => payment.status === "VERIFIED");
  if (!paid) return { consumed: false, message: "Orden sin pago verificado; consumo pendiente." };

  await prisma.inventoryLocation.upsert({
    where: { id: mainLocationId },
    update: {},
    create: { id: mainLocationId, branchId, name: "Almacén principal", type: "MAIN" },
  });

  for (const item of order.items) {
    const recipe = item.product.recipe ?? (await ensureBuilderRecipe(item.productId));
    if (!recipe) continue;
    const recipeIngredients = item.product.recipe?.ingredients ?? (await prisma.recipeIngredient.findMany({ where: { recipeId: recipe.id } }));
    for (const recipeIngredient of recipeIngredients) {
      const stockItem = await ensureStockItem(recipeIngredient.ingredientId, mainLocationId);
      const quantity = decimalToNumber(recipeIngredient.quantity) * item.quantity * (1 + decimalToNumber(recipeIngredient.wasteFactor));
      const lastPurchase = await prisma.inventoryMovement.findFirst({
        where: { ingredientId: recipeIngredient.ingredientId, unitCost: { not: null } },
        orderBy: { createdAt: "desc" },
      });
      await prisma.stockItem.update({
        where: { id: stockItem.id },
        data: { quantity: { decrement: quantity } },
      });
      await prisma.inventoryMovement.create({
        data: {
          ingredientId: recipeIngredient.ingredientId,
          locationId: mainLocationId,
          type: "SALE_CONSUMPTION",
          quantity: -quantity,
          unitCost: lastPurchase?.unitCost,
          reference,
          notes: `Consumo automático por venta ${orderId} / ${item.nameSnapshot}`,
        },
      });
    }
  }

  await prisma.eventLog.create({
    data: {
      tenantId: "tenant_balibowlhouse",
      branchId,
      name: "inventory.sale_consumption.completed",
      category: "inventory",
      source: "server-action",
      payload: { orderId, reference },
    },
  });
  revalidatePath("/inventory");
  revalidatePath("/recipes");
  revalidatePath("/reports");
  return { consumed: true, message: "Inventario descontado por receta." };
}

