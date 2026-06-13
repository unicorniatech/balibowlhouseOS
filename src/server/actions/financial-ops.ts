"use server";

import { revalidatePath } from "next/cache";
import { getPrisma } from "@/lib/prisma/client";

const branchId = "branch_balibowlhouse_centro";
const mainLocationId = "location_main_mock";
const tenantId = "tenant_balibowlhouse";
const mockUserId = "user_cashier_mock";

export type FinancialActionResult = {
  ok: boolean;
  message: string;
  id?: string;
};

export type SupplierRow = {
  id: string;
  name: string;
  contact: string | null;
  phone: string | null;
  email: string | null;
  category: string | null;
  notes: string | null;
  isActive: boolean;
  purchaseCount: number;
  totalSpend: number;
  lastPurchase: string | null;
};

export type PurchaseOrderRow = {
  id: string;
  supplierId: string;
  supplierName: string;
  status: string;
  expectedAt: string | null;
  estimatedTotal: number;
  actualTotal: number;
  notes: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    ingredientId: string;
    ingredientName: string;
    unit: string;
    quantity: number;
    unitCost: number;
    receivedQty: number;
    missingQty: number;
  }>;
};

export type CostHistoryRow = {
  id: string;
  ingredientName: string;
  supplierName: string | null;
  purchaseOrderId: string | null;
  previousCost: number;
  newCost: number;
  quantity: number;
  unitCost: number;
  createdAt: string;
};

export type FinanceSnapshot = {
  connected: boolean;
  suppliers: SupplierRow[];
  purchaseOrders: PurchaseOrderRow[];
  costHistory: CostHistoryRow[];
  ingredients: Array<{ id: string; name: string; unit: string; stock: number; reorderPoint: number; averageCost: number }>;
  kpis: {
    activeSuppliers: number;
    totalPurchases: number;
    accumulatedSpend: number;
    inventoryValue: number;
    monthPurchases: number;
    monthSales: number;
    grossMargin: number;
    estimatedMargin: number;
    accumulatedWaste: number;
  };
  alerts: Array<{ type: string; title: string; detail: string }>;
  topExpensiveIngredients: Array<{ name: string; averageCost: number; stock: number; unit: string }>;
};

type SupplierInput = {
  name: string;
  contact?: string;
  phone?: string;
  email?: string;
  category?: string;
  notes?: string;
  isActive?: boolean;
};

type PurchaseOrderInput = {
  supplierId: string;
  expectedAt?: string;
  notes?: string;
  items: Array<{ ingredientId: string; quantity: number; unitCost: number }>;
};

type ReceiptInput = {
  purchaseOrderId: string;
  mode: "PARTIAL" | "FULL";
  idempotencyKey: string;
  notes?: string;
  items: Array<{ purchaseOrderItemId: string; quantityReceived: number; unitCost: number; quantityMissing?: number }>;
};

function numberValue(value: unknown) {
  return Number(value ?? 0);
}

function monthStart() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

function sanitizeText(value?: string) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

async function ensureMainLocation() {
  const prisma = getPrisma();
  return prisma.inventoryLocation.upsert({
    where: { id: mainLocationId },
    update: {},
    create: { id: mainLocationId, branchId, name: "Almacén principal", type: "MAIN" },
  });
}

async function audit(action: string, entityName: string, entityId: string, after: Record<string, unknown>) {
  const prisma = getPrisma();
  await prisma.auditLog.create({
    data: {
      tenantId,
      branchId,
      userId: mockUserId,
      action,
      entityName,
      entityId,
      after: JSON.parse(JSON.stringify(after)) as object,
      metadata: { phase: "4A", source: "financial-ops" },
    },
  });
}

function revalidateFinancialViews() {
  ["/suppliers", "/purchases", "/cost-history", "/finance", "/inventory", "/reports/purchases", "/reports/costs", "/reports/margins"].forEach((path) =>
    revalidatePath(path),
  );
}

async function buildPurchaseOrderRows(): Promise<PurchaseOrderRow[]> {
  const prisma = getPrisma();
  const orders = await prisma.purchaseOrder.findMany({
    orderBy: { createdAt: "desc" },
    take: 40,
    include: {
      supplier: true,
      items: { include: { ingredient: true, receiptItems: true } },
    },
  });
  return orders.map((order) => ({
    id: order.id,
    supplierId: order.supplierId,
    supplierName: order.supplier.name,
    status: order.status,
    expectedAt: order.expectedAt?.toISOString() ?? null,
    estimatedTotal: numberValue(order.estimatedTotal || order.total),
    actualTotal: numberValue(order.actualTotal),
    notes: order.notes,
    createdAt: order.createdAt.toISOString(),
    items: order.items.map((item) => {
      const receivedQty = item.receiptItems.reduce((total, receiptItem) => total + numberValue(receiptItem.quantityReceived), 0);
      const missingQty = Math.max(0, numberValue(item.quantity) - receivedQty);
      return {
        id: item.id,
        ingredientId: item.ingredientId,
        ingredientName: item.ingredient.name,
        unit: item.ingredient.unit,
        quantity: numberValue(item.quantity),
        unitCost: numberValue(item.unitCost),
        receivedQty,
        missingQty,
      };
    }),
  }));
}

export async function loadFinancialSnapshot(): Promise<FinanceSnapshot> {
  try {
    const prisma = getPrisma();
    const start = monthStart();
    const [suppliers, purchaseOrders, costHistory, ingredients, monthOrders, monthSaleOrders, wasteMovements] = await Promise.all([
      prisma.supplier.findMany({ where: { branchId }, orderBy: { name: "asc" }, include: { purchaseOrders: true } }),
      buildPurchaseOrderRows(),
      prisma.ingredientCostHistory.findMany({
        orderBy: { createdAt: "desc" },
        take: 40,
        include: { ingredient: true, supplier: true },
      }),
      prisma.ingredient.findMany({ where: { branchId }, orderBy: { name: "asc" }, include: { stockItems: true } }),
      prisma.purchaseOrder.findMany({ where: { createdAt: { gte: start } } }),
      prisma.order.findMany({ where: { createdAt: { gte: start }, status: { not: "CANCELLED" } } }),
      prisma.inventoryMovement.findMany({ where: { type: "WASTE" } }),
    ]);

    const supplierRows = suppliers.map((supplier) => {
      const spend = supplier.purchaseOrders.reduce((total, order) => total + numberValue(order.actualTotal || order.total), 0);
      const last = supplier.purchaseOrders.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0]?.createdAt ?? null;
      return {
        id: supplier.id,
        name: supplier.name,
        contact: supplier.contact,
        phone: supplier.phone,
        email: supplier.email,
        category: supplier.category,
        notes: supplier.notes,
        isActive: supplier.isActive,
        purchaseCount: supplier.purchaseOrders.length,
        totalSpend: spend,
        lastPurchase: last?.toISOString() ?? null,
      };
    });

    const ingredientRows = ingredients.map((ingredient) => {
      const stock = ingredient.stockItems.reduce((total, stockItem) => total + numberValue(stockItem.quantity), 0);
      return {
        id: ingredient.id,
        name: ingredient.name,
        unit: ingredient.unit,
        stock,
        reorderPoint: numberValue(ingredient.reorderPoint),
        averageCost: numberValue(ingredient.averageCost),
      };
    });

    const inventoryValue = ingredientRows.reduce((total, ingredient) => total + ingredient.stock * ingredient.averageCost, 0);
    const monthPurchases = monthOrders.reduce((total, order) => total + numberValue(order.actualTotal || order.total), 0);
    const monthSales = monthSaleOrders.reduce((total, order) => total + numberValue(order.total), 0);
    const estimatedCost = monthSales * 0.38;
    const grossMargin = monthSales > 0 ? ((monthSales - estimatedCost) / monthSales) * 100 : 0;
    const accumulatedWaste = wasteMovements.reduce((total, movement) => total + Math.abs(numberValue(movement.quantity)) * numberValue(movement.unitCost), 0);

    const recentCostAlerts = costHistory
      .filter((row) => numberValue(row.previousCost) > 0)
      .filter((row) => Math.abs(numberValue(row.newCost) - numberValue(row.previousCost)) / numberValue(row.previousCost) > 0.15)
      .slice(0, 5)
      .map((row) => ({
        type: "COST_VARIATION",
        title: `${row.ingredient.name}: variación >15%`,
        detail: `${numberValue(row.previousCost).toFixed(2)} -> ${numberValue(row.newCost).toFixed(2)}`,
      }));
    const staleSupplierAlerts = supplierRows
      .filter((supplier) => supplier.isActive)
      .filter((supplier) => !supplier.lastPurchase || Date.now() - new Date(supplier.lastPurchase).getTime() > 30 * 86_400_000)
      .slice(0, 4)
      .map((supplier) => ({ type: "SUPPLIER_STALE", title: `${supplier.name} sin compra reciente`, detail: supplier.category ?? "Proveedor activo" }));
    const openOrderIngredientIds = new Set(purchaseOrders.filter((order) => ["DRAFT", "SENT", "PARTIAL"].includes(order.status)).flatMap((order) => order.items.map((item) => item.ingredientId)));
    const criticalAlerts = ingredientRows
      .filter((ingredient) => ingredient.stock <= ingredient.reorderPoint * 0.35 && !openOrderIngredientIds.has(ingredient.id))
      .slice(0, 5)
      .map((ingredient) => ({ type: "CRITICAL_NO_PO", title: `${ingredient.name} crítico sin OC abierta`, detail: `${ingredient.stock} ${ingredient.unit} disponibles` }));

    return {
      connected: true,
      suppliers: supplierRows,
      purchaseOrders,
      costHistory: costHistory.map((row) => ({
        id: row.id,
        ingredientName: row.ingredient.name,
        supplierName: row.supplier?.name ?? null,
        purchaseOrderId: row.purchaseOrderId,
        previousCost: numberValue(row.previousCost),
        newCost: numberValue(row.newCost),
        quantity: numberValue(row.quantity),
        unitCost: numberValue(row.unitCost),
        createdAt: row.createdAt.toISOString(),
      })),
      ingredients: ingredientRows,
      kpis: {
        activeSuppliers: supplierRows.filter((supplier) => supplier.isActive).length,
        totalPurchases: purchaseOrders.length,
        accumulatedSpend: supplierRows.reduce((total, supplier) => total + supplier.totalSpend, 0),
        inventoryValue,
        monthPurchases,
        monthSales,
        grossMargin,
        estimatedMargin: grossMargin,
        accumulatedWaste,
      },
      alerts: [...criticalAlerts, ...recentCostAlerts, ...staleSupplierAlerts],
      topExpensiveIngredients: [...ingredientRows].sort((a, b) => b.averageCost - a.averageCost).slice(0, 8),
    };
  } catch {
    return {
      connected: false,
      suppliers: [],
      purchaseOrders: [],
      costHistory: [],
      ingredients: [],
      kpis: {
        activeSuppliers: 0,
        totalPurchases: 0,
        accumulatedSpend: 0,
        inventoryValue: 0,
        monthPurchases: 0,
        monthSales: 0,
        grossMargin: 0,
        estimatedMargin: 0,
        accumulatedWaste: 0,
      },
      alerts: [],
      topExpensiveIngredients: [],
    };
  }
}

export async function createSupplier(input: SupplierInput): Promise<FinancialActionResult> {
  try {
    if (!sanitizeText(input.name)) return { ok: false, message: "El proveedor necesita nombre." };
    const prisma = getPrisma();
    const supplier = await prisma.supplier.create({
      data: {
        branchId,
        name: input.name.trim(),
        contact: sanitizeText(input.contact),
        phone: sanitizeText(input.phone),
        email: sanitizeText(input.email),
        category: sanitizeText(input.category),
        notes: sanitizeText(input.notes),
        isActive: input.isActive ?? true,
      },
    });
    await audit("SUPPLIER_CREATED", "Supplier", supplier.id, input);
    revalidateFinancialViews();
    return { ok: true, message: "Proveedor creado.", id: supplier.id };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "No se pudo crear proveedor." };
  }
}

export async function createPurchaseOrder(input: PurchaseOrderInput): Promise<FinancialActionResult> {
  try {
    if (!input.supplierId) return { ok: false, message: "Selecciona proveedor." };
    const validItems = input.items.filter((item) => item.ingredientId && item.quantity > 0 && item.unitCost > 0);
    if (validItems.length === 0) return { ok: false, message: "Agrega al menos un item con cantidad y costo." };
    const prisma = getPrisma();
    const estimatedTotal = validItems.reduce((total, item) => total + item.quantity * item.unitCost, 0);
    const order = await prisma.purchaseOrder.create({
      data: {
        supplierId: input.supplierId,
        status: "SENT",
        expectedAt: input.expectedAt ? new Date(input.expectedAt) : undefined,
        estimatedTotal,
        total: estimatedTotal,
        notes: sanitizeText(input.notes),
        items: {
          create: validItems.map((item) => ({
            ingredientId: item.ingredientId,
            quantity: item.quantity,
            unitCost: item.unitCost,
          })),
        },
      },
    });
    await audit("PURCHASE_ORDER_CREATED", "PurchaseOrder", order.id, input);
    revalidateFinancialViews();
    return { ok: true, message: "Orden de compra creada.", id: order.id };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "No se pudo crear orden." };
  }
}

export async function receivePurchaseOrder(input: ReceiptInput): Promise<FinancialActionResult> {
  try {
    const prisma = getPrisma();
    await ensureMainLocation();
    const receiptId = `receipt_${input.idempotencyKey}`;
    const existing = await prisma.goodsReceipt.findUnique({ where: { id: receiptId } });
    if (existing) return { ok: true, message: "Recepción ya registrada.", id: existing.id };

    const order = await prisma.purchaseOrder.findUnique({
      where: { id: input.purchaseOrderId },
      include: {
        supplier: true,
        items: { include: { ingredient: { include: { stockItems: true } }, receiptItems: true } },
      },
    });
    if (!order) return { ok: false, message: "Orden de compra no encontrada." };
    if (["RECEIVED", "CANCELLED"].includes(order.status)) return { ok: false, message: "La orden ya no permite recepción." };

    const receipt = await prisma.$transaction(async (tx) => {
      const createdReceipt = await tx.goodsReceipt.create({
        data: { id: receiptId, purchaseOrderId: order.id, notes: sanitizeText(input.notes) ?? `Recepción ${input.mode}` },
      });

      for (const orderItem of order.items) {
        const requested = input.items.find((item) => item.purchaseOrderItemId === orderItem.id);
        if (!requested) continue;
        const alreadyReceived = orderItem.receiptItems.reduce((total, item) => total + numberValue(item.quantityReceived), 0);
        const remaining = Math.max(0, numberValue(orderItem.quantity) - alreadyReceived);
        const quantityReceived = input.mode === "FULL" ? remaining : Math.min(remaining, Math.max(0, requested.quantityReceived));
        const quantityMissing = Math.max(0, requested.quantityMissing ?? remaining - quantityReceived);
        if (quantityReceived <= 0 && quantityMissing <= 0) continue;

        const stockItem = await tx.stockItem.upsert({
          where: { ingredientId_locationId: { ingredientId: orderItem.ingredientId, locationId: mainLocationId } },
          update: {},
          create: { ingredientId: orderItem.ingredientId, locationId: mainLocationId, quantity: 0 },
        });
        const currentStock = numberValue(stockItem.quantity);
        const previousCost = numberValue(orderItem.ingredient.averageCost) || numberValue(orderItem.unitCost);
        const unitCost = requested.unitCost > 0 ? requested.unitCost : numberValue(orderItem.unitCost);
        const nextStock = currentStock + quantityReceived;
        const nextAverageCost = quantityReceived > 0 && nextStock > 0 ? (currentStock * previousCost + quantityReceived * unitCost) / nextStock : previousCost;

        await tx.goodsReceiptItem.create({
          data: {
            goodsReceiptId: createdReceipt.id,
            purchaseOrderItemId: orderItem.id,
            quantityReceived,
            quantityMissing,
            unitCost,
            notes: quantityMissing > 0 ? `Faltante registrado: ${quantityMissing} ${orderItem.ingredient.unit}` : undefined,
          },
        });

        if (quantityReceived > 0) {
          await tx.stockItem.update({ where: { id: stockItem.id }, data: { quantity: { increment: quantityReceived } } });
          await tx.inventoryMovement.create({
            data: {
              ingredientId: orderItem.ingredientId,
              locationId: mainLocationId,
              type: "PURCHASE_RECEIPT",
              quantity: quantityReceived,
              unitCost,
              reference: `PO:${order.id}:RECEIPT:${createdReceipt.id}`,
              notes: `Recepción ${order.supplier.name}`,
            },
          });
          await tx.ingredient.update({ where: { id: orderItem.ingredientId }, data: { averageCost: nextAverageCost } });
          await tx.ingredientCostHistory.create({
            data: {
              ingredientId: orderItem.ingredientId,
              supplierId: order.supplierId,
              purchaseOrderId: order.id,
              previousCost,
              newCost: nextAverageCost,
              quantity: quantityReceived,
              unitCost,
            },
          });
        }
      }

      const refreshedItems = await tx.purchaseOrderItem.findMany({
        where: { purchaseOrderId: order.id },
        include: { receiptItems: true },
      });
      const receivedValue = refreshedItems.reduce(
        (total, item) => total + item.receiptItems.reduce((sub, receiptItem) => sub + numberValue(receiptItem.quantityReceived) * numberValue(receiptItem.unitCost), 0),
        0,
      );
      const anyReceived = refreshedItems.some((item) => item.receiptItems.some((receiptItem) => numberValue(receiptItem.quantityReceived) > 0));
      const allReceived = refreshedItems.every((item) => {
        const receivedQty = item.receiptItems.reduce((total, receiptItem) => total + numberValue(receiptItem.quantityReceived), 0);
        return receivedQty >= numberValue(item.quantity);
      });
      await tx.purchaseOrder.update({
        where: { id: order.id },
        data: { status: allReceived ? "RECEIVED" : anyReceived ? "PARTIAL" : order.status, actualTotal: receivedValue, total: receivedValue || order.total },
      });
      return createdReceipt;
    });

    await audit("PURCHASE_ORDER_RECEIVED", "GoodsReceipt", receipt.id, input);
    revalidateFinancialViews();
    return { ok: true, message: input.mode === "FULL" ? "Recepción completa registrada." : "Recepción parcial registrada.", id: receipt.id };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "No se pudo registrar recepción." };
  }
}
