"use server";

import { revalidatePath } from "next/cache";
import { getPrisma } from "@/lib/prisma/client";
import { posCatalog } from "@/domains/pos/pos-data";
import { attachCustomerToOrder, awardSalePointsForVerifiedOrder } from "@/server/actions/customer-engagement";
import { recordAuditLog } from "@/server/actions/audit-service";

const tenantId = "tenant_balibowlhouse";
const branchId = "branch_balibowlhouse_centro";
const kitchenStationId = "station_kitchen_cold";
const beverageStationId = "station_beverage_01";
const printerId = "printer_cashier_mock";
const customerTemplateId = "template_customer_ticket_mock";
const cashierId = "user_cashier_mock";

export type TableStatus = "LIBRE" | "ORDENANDO" | "PEDIDO_ENVIADO" | "LISTO" | "SERVIDO";

export type TableRow = {
  id: string;
  code: string;
  name: string;
  seats: number;
  status: TableStatus;
  url: string;
  activeOrderId: string | null;
  activeOrderTotal: number | null;
};

export type TablesSnapshot = {
  connected: boolean;
  tables: TableRow[];
};

export type DigitalMenuSnapshot = {
  connected: boolean;
  table: { id: string; code: string; name: string } | null;
  categories: Array<{ id: string; name: string }>;
  products: Array<{
    id: string;
    category: string;
    name: string;
    description: string;
    price: number;
    station: string;
    routeTarget: "KITCHEN" | "BEVERAGE" | "BOTH";
    ingredients: string[];
    loyaltyPoints: number;
  }>;
};

export type QrOrderInput = {
  tableCode: string;
  customerName?: string;
  customerPhone?: string;
  notes?: string;
  items: Array<{ productId: string; quantity: number; notes?: string }>;
};

export type QrActionResult = {
  ok: boolean;
  message: string;
  orderId?: string;
};

function normalizeTableCode(value: string) {
  const raw = value.trim().toLowerCase();
  if (!raw) return "t1";
  if (/^\d+$/.test(raw)) return `t${raw}`;
  return raw.startsWith("mesa-") ? `t${raw.replace("mesa-", "")}` : raw;
}

function tableUrl(code: string) {
  return `/order?table=${code.replace(/^t/, "")}`;
}

function numberValue(value: unknown) {
  return Number(value ?? 0);
}

async function ensureQrFoundation() {
  const prisma = getPrisma();
  await prisma.tenant.upsert({
    where: { slug: "balibowlhouse" },
    update: {},
    create: { id: tenantId, name: "BaliBowlHouse", slug: "balibowlhouse", locale: "es-MX" },
  });
  await prisma.branch.upsert({
    where: { id: branchId },
    update: {},
    create: { id: branchId, tenantId, name: "BaliBowlHouse Centro", timezone: "America/Mexico_City", currency: "MXN" },
  });
  await prisma.user.upsert({
    where: { id: cashierId },
    update: {},
    create: { id: cashierId, tenantId, branchId, name: "Sofi Caja", email: "caja@balibowlhouse.mock" },
  });
  const [bowls, drinks, extras] = await Promise.all([
    prisma.category.upsert({ where: { id: "category_bowls" }, update: {}, create: { id: "category_bowls", branchId, name: "Poke Bowls", sortOrder: 1 } }),
    prisma.category.upsert({ where: { id: "category_drinks" }, update: {}, create: { id: "category_drinks", branchId, name: "Bebidas", sortOrder: 2 } }),
    prisma.category.upsert({ where: { id: "category_extras" }, update: {}, create: { id: "category_extras", branchId, name: "Extras", sortOrder: 3 } }),
  ]);
  await Promise.all([
    prisma.kitchenStation.upsert({ where: { id: kitchenStationId }, update: {}, create: { id: kitchenStationId, branchId, name: "Cocina fría", code: "KDS-COLD" } }),
    prisma.beverageStation.upsert({ where: { id: beverageStationId }, update: {}, create: { id: beverageStationId, branchId, name: "Barra de bebidas", code: "BEV-01" } }),
    prisma.printer.upsert({ where: { id: printerId }, update: {}, create: { id: printerId, branchId, name: "Impresora Caja Mock", kind: "THERMAL_80MM", isDefault: true } }),
    prisma.printTemplate.upsert({ where: { id: customerTemplateId }, update: {}, create: { id: customerTemplateId, name: "Ticket cliente mock", type: "CUSTOMER_TICKET", content: "QR {{order.total}}" } }),
  ]);
  const categoryByName = { Bowls: bowls.id, Bebidas: drinks.id, Extras: extras.id };
  for (const product of posCatalog) {
    await prisma.product.upsert({
      where: { id: product.id },
      update: { name: product.name, description: product.description, routeTarget: product.routeTarget },
      create: {
        id: product.id,
        branchId,
        categoryId: categoryByName[product.category],
        name: product.name,
        description: product.description,
        sku: `BBH-${product.id.toUpperCase()}`,
        routeTarget: product.routeTarget,
      },
    });
    await prisma.productVariant.upsert({
      where: { id: `${product.id}_default` },
      update: { price: product.price, isDefault: true, isActive: true },
      create: { id: `${product.id}_default`, productId: product.id, name: "Regular", price: product.price, isDefault: true },
    });
  }
  for (let index = 1; index <= 4; index += 1) {
    await prisma.diningTable.upsert({
      where: { branchId_code: { branchId, code: `t${index}` } },
      update: { name: `Mesa ${index}`, isActive: true },
      create: { id: `table_t${index}`, branchId, code: `t${index}`, name: `Mesa ${index}`, seats: 2 },
    });
  }
}

function deriveTableStatus(order?: { status: string } | null, hasOpenSession?: boolean): TableStatus {
  if (!order) return hasOpenSession ? "ORDENANDO" : "LIBRE";
  if (order.status === "READY") return "LISTO";
  if (order.status === "DELIVERED") return "SERVIDO";
  return "PEDIDO_ENVIADO";
}

export async function loadTablesSnapshot(): Promise<TablesSnapshot> {
  try {
    const prisma = getPrisma();
    await ensureQrFoundation();
    const tables = await prisma.diningTable.findMany({
      where: { branchId, isActive: true },
      orderBy: { code: "asc" },
      include: {
        qrSessions: { where: { status: "ORDERING" }, take: 1 },
        orders: {
          where: { status: { in: ["PENDING", "PREPARING", "READY", "DELIVERED"] } },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });
    return {
      connected: true,
      tables: tables.map((table) => {
        const order = table.orders[0];
        return {
          id: table.id,
          code: table.code,
          name: table.name,
          seats: table.seats,
          status: deriveTableStatus(order, table.qrSessions.length > 0),
          url: tableUrl(table.code),
          activeOrderId: order?.id ?? null,
          activeOrderTotal: order ? numberValue(order.total) : null,
        };
      }),
    };
  } catch (error) {
    console.error("Tables snapshot fallback", error);
    return {
      connected: false,
      tables: [1, 2, 3, 4].map((index) => ({
        id: `table_t${index}`,
        code: `t${index}`,
        name: `Mesa ${index}`,
        seats: 2,
        status: "LIBRE",
        url: `/order?table=${index}`,
        activeOrderId: null,
        activeOrderTotal: null,
      })),
    };
  }
}

export async function loadDigitalMenuSnapshot(tableParam?: string): Promise<DigitalMenuSnapshot> {
  try {
    const prisma = getPrisma();
    await ensureQrFoundation();
    const code = normalizeTableCode(tableParam ?? "1");
    const [table, categories, products] = await Promise.all([
      prisma.diningTable.findUnique({ where: { branchId_code: { branchId, code } } }),
      prisma.category.findMany({ where: { branchId }, orderBy: { sortOrder: "asc" } }),
      prisma.product.findMany({ where: { branchId, isActive: true }, include: { category: true, variants: true }, orderBy: { name: "asc" } }),
    ]);
    return {
      connected: true,
      table: table ? { id: table.id, code: table.code, name: table.name } : null,
      categories: categories.map((category) => ({ id: category.id, name: category.name })),
      products: products.map((product) => {
        const fallback = posCatalog.find((item) => item.id === product.id);
        const defaultVariant = product.variants.find((variant) => variant.isDefault) ?? product.variants[0];
        const price = numberValue(defaultVariant?.price ?? fallback?.price ?? 0);
        return {
          id: product.id,
          category: fallback?.category ?? product.category.name,
          name: product.name,
          description: product.description ?? fallback?.description ?? "",
          price,
          station: product.routeTarget === "BEVERAGE" ? "Barra" : "Cocina",
          routeTarget: product.routeTarget,
          ingredients: fallback?.ingredients ?? [],
          loyaltyPoints: fallback?.loyaltyPoints ?? Math.floor(price / 10),
        };
      }),
    };
  } catch (error) {
    console.error("Digital menu fallback", error);
    return {
      connected: false,
      table: { id: "table_t1", code: "t1", name: "Mesa 1" },
      categories: [{ id: "category_bowls", name: "Poke Bowls" }, { id: "category_drinks", name: "Bebidas" }, { id: "category_extras", name: "Extras" }],
      products: posCatalog,
    };
  }
}

function revalidateQrFlow() {
  for (const path of ["/tables", "/order", "/pos", "/kds", "/beverages", "/customer-display", "/audit"]) {
    try {
      revalidatePath(path);
    } catch {
      // Revalidation is best-effort when actions are exercised by local validation scripts.
    }
  }
}

export async function createQrOrder(input: QrOrderInput): Promise<QrActionResult> {
  if (!input.items.length) return { ok: false, message: "Agrega al menos un producto." };
  try {
    const prisma = getPrisma();
    await ensureQrFoundation();
    const tableCode = normalizeTableCode(input.tableCode);
    const table = await prisma.diningTable.findUnique({ where: { branchId_code: { branchId, code: tableCode } } });
    if (!table) return { ok: false, message: "Mesa no encontrada." };

    const quantities = new Map(input.items.map((item) => [item.productId, Math.max(1, item.quantity)]));
    const products = await prisma.product.findMany({ where: { id: { in: Array.from(quantities.keys()) }, branchId }, include: { variants: true } });
    if (!products.length) return { ok: false, message: "No encontramos productos válidos." };

    const subtotal = products.reduce((total, product) => {
      const fallback = posCatalog.find((item) => item.id === product.id);
      const defaultVariant = product.variants.find((variant) => variant.isDefault) ?? product.variants[0];
      return total + numberValue(defaultVariant?.price ?? fallback?.price ?? 0) * (quantities.get(product.id) ?? 1);
    }, 0);
    const orderId = `qr_order_${crypto.randomUUID()}`;

    await prisma.$transaction(async (tx) => {
      await tx.order.create({
        data: {
          id: orderId,
          branchId,
          tableId: table.id,
          source: "QR_ORDER",
          status: "PENDING",
          subtotal,
          total: subtotal,
          notes: input.notes?.trim() ? `QR Mesa ${table.name}: ${input.notes.trim()}` : `QR Mesa ${table.name}`,
          items: {
            create: products.map((product) => {
              const quantity = quantities.get(product.id) ?? 1;
              const fallback = posCatalog.find((item) => item.id === product.id);
              const defaultVariant = product.variants.find((variant) => variant.isDefault) ?? product.variants[0];
              const unitPrice = numberValue(defaultVariant?.price ?? fallback?.price ?? 0);
              return {
                id: `${orderId}_${product.id}`,
                productId: product.id,
                productVariantId: defaultVariant?.id,
                nameSnapshot: product.name,
                quantity,
                unitPrice,
                total: unitPrice * quantity,
                routeTarget: product.routeTarget,
                notes: input.items.find((item) => item.productId === product.id)?.notes,
              };
            }),
          },
          payments: {
            create: {
              id: `${orderId}_payment`,
              method: "CASH",
              status: "PENDING",
              amount: subtotal,
              reference: `QR-PAGO-CAJA-${orderId.slice(-6).toUpperCase()}`,
            },
          },
        },
      });
      await tx.qrSession.upsert({
        where: { token: `qr-${table.code}` },
        update: { tableId: table.id, status: "ORDER_SENT" },
        create: { tableId: table.id, token: `qr-${table.code}`, status: "ORDER_SENT" },
      });
    });

    await attachCustomerToOrder({
      orderId,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      total: subtotal,
      paymentVerified: false,
    });

    const orderItems = await prisma.orderItem.findMany({ where: { orderId } });
    const kitchenItems = orderItems.filter((item) => item.routeTarget === "KITCHEN" || item.routeTarget === "BOTH");
    const beverageItems = orderItems.filter((item) => item.routeTarget === "BEVERAGE" || item.routeTarget === "BOTH");
    await Promise.all([
      kitchenItems.length
        ? prisma.kitchenTicket.create({
            data: {
              id: `${orderId}_kitchen_ticket`,
              orderId,
              kitchenStationId,
              status: "PENDING",
              items: { create: kitchenItems.map((item) => ({ id: `${orderId}_kitchen_${item.id}`, orderItemId: item.id, status: "PENDING" })) },
            },
          })
        : Promise.resolve(),
      beverageItems.length
        ? prisma.kitchenTicket.create({
            data: {
              id: `${orderId}_beverage_ticket`,
              orderId,
              beverageStationId,
              status: "PENDING",
              items: { create: beverageItems.map((item) => ({ id: `${orderId}_beverage_${item.id}`, orderItemId: item.id, status: "PENDING" })) },
            },
          })
        : Promise.resolve(),
      prisma.printJob.create({
        data: {
          id: `${orderId}_print_customer`,
          printerId,
          templateId: customerTemplateId,
          orderId,
          status: "QUEUED",
          payload: {
            source: "QR_ORDER",
            table: table.name,
            total: subtotal,
            loyaltyQrUrl: `/club?order=${orderId}`,
            reviewQrUrl: `/reviews?order=${orderId}`,
          },
          offlineQueuedAt: new Date(),
        },
      }),
      prisma.eventLog.create({
        data: {
          tenantId,
          branchId,
          name: "qr_order.created",
          category: "ordering",
          source: "qr-ordering",
          payload: { orderId, tableId: table.id, tableCode: table.code, total: subtotal, items: input.items.length },
        },
      }),
    ]);

    await recordAuditLog({
      userId: null,
      action: "QR_ORDER_CREATED",
      module: "QR_ORDERING",
      entityName: "Order",
      entityId: orderId,
      after: { orderId, tableCode: table.code, total: subtotal, source: "QR_ORDER" },
    });

    revalidateQrFlow();
    return { ok: true, message: `Pedido enviado desde ${table.name}. Paga en caja para sumar puntos.`, orderId };
  } catch (error) {
    console.error("QR order failed", error);
    return { ok: false, message: "No pudimos enviar el pedido. Intenta de nuevo en caja." };
  }
}

export async function updateQrOrderStatus(input: { orderId: string; action: "ACCEPT" | "REJECT" | "MARK_PAID"; userId: string }): Promise<QrActionResult> {
  try {
    const prisma = getPrisma();
    const order = await prisma.order.findUnique({ where: { id: input.orderId }, include: { payments: true } });
    if (!order) return { ok: false, message: "Pedido no encontrado." };
    if (input.action === "REJECT") {
      await prisma.order.update({ where: { id: order.id }, data: { status: "CANCELLED", notes: `${order.notes ?? ""} · Rechazado en POS`.trim() } });
      await recordAuditLog({ userId: input.userId, action: "QR_ORDER_REJECTED", module: "POS", entityName: "Order", entityId: order.id, after: { status: "CANCELLED" } });
      revalidateQrFlow();
      return { ok: true, message: "Pedido QR rechazado." };
    }
    if (input.action === "MARK_PAID") {
      const payment = order.payments[0];
      if (payment) await prisma.payment.update({ where: { id: payment.id }, data: { status: "VERIFIED" } });
      await awardSalePointsForVerifiedOrder(order.id);
      await recordAuditLog({ userId: input.userId, action: "QR_ORDER_MARKED_PAID", module: "POS", entityName: "Order", entityId: order.id, after: { payment: "VERIFIED" } });
      revalidateQrFlow();
      return { ok: true, message: "Pedido QR marcado como pagado." };
    }
    await prisma.eventLog.create({
      data: { tenantId, branchId, name: "qr_order.accepted", category: "ordering", source: "pos", payload: { orderId: order.id } },
    });
    await recordAuditLog({ userId: input.userId, action: "QR_ORDER_ACCEPTED", module: "POS", entityName: "Order", entityId: order.id, after: { status: order.status } });
    revalidateQrFlow();
    return { ok: true, message: "Pedido QR aceptado y enviado a cocina/barra." };
  } catch (error) {
    console.error("QR order status failed", error);
    return { ok: false, message: "No se pudo actualizar el pedido QR." };
  }
}
