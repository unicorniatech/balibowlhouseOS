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

export type TableStatus = "LIBRE" | "ORDENANDO" | "PENDIENTE_CAJA" | "EN_PREPARACION" | "LISTO" | "SERVIDO";
export type QrOrderStatus = "ORDENANDO" | "PENDIENTE_CAJA" | "ACEPTADO" | "PAGADO" | "EN_PREPARACION" | "LISTO" | "SERVIDO" | "RECHAZADO";

export type TableRow = {
  id: string;
  code: string;
  name: string;
  seats: number;
  status: TableStatus;
  url: string;
  activeSessionId: string | null;
  activeSessionStatus: QrOrderStatus | null;
  activeOrderId: string | null;
  activeOrderTotal: number | null;
  customerName: string | null;
  customerPhone: string | null;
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

export type QrTicketSnapshot = {
  connected: boolean;
  order: {
    id: string;
    status: string;
    qrStatus: QrOrderStatus | null;
    tableName: string;
    customerName: string | null;
    notes: string | null;
    total: number;
    items: Array<{ name: string; quantity: number; unitPrice: number; total: number; notes: string | null }>;
    loyaltyQrUrl: string;
    reviewQrUrl: string;
  } | null;
};

export type QrHistorySnapshot = {
  connected: boolean;
  tables: Array<{ id: string; code: string; name: string }>;
  rows: Array<{
    sessionId: string;
    tableName: string;
    orderId: string | null;
    status: QrOrderStatus;
    customerName: string | null;
    customerPhone: string | null;
    total: number | null;
    startedAt: string;
    closedAt: string | null;
  }>;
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

async function logQrEvent(name: string, payload: Record<string, unknown>, userId?: string | null) {
  const prisma = getPrisma();
  await prisma.eventLog.create({
    data: {
      tenantId,
      branchId,
      name,
      category: "ordering",
      source: "qr-ordering",
      payload: JSON.parse(JSON.stringify(payload)),
    },
  });
  await recordAuditLog({
    userId: userId ?? null,
    action: name.toUpperCase().replaceAll(".", "_"),
    module: "QR_ORDERING",
    entityName: String(payload.entityName ?? "Order"),
    entityId: typeof payload.orderId === "string" ? payload.orderId : typeof payload.sessionId === "string" ? payload.sessionId : null,
    after: payload,
  });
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

function deriveTableStatus(session?: { status: string; order?: { status: string } | null } | null): TableStatus {
  if (!session) return "LIBRE";
  if (session.status === "ORDENANDO") return "ORDENANDO";
  if (session.status === "PENDIENTE_CAJA" || session.status === "ACEPTADO" || session.status === "PAGADO") return "PENDIENTE_CAJA";
  if (session.status === "LISTO" || session.order?.status === "READY") return "LISTO";
  if (session.status === "SERVIDO" || session.order?.status === "DELIVERED") return "SERVIDO";
  return "EN_PREPARACION";
}

export async function loadTablesSnapshot(): Promise<TablesSnapshot> {
  try {
    const prisma = getPrisma();
    await ensureQrFoundation();
    const tables = await prisma.diningTable.findMany({
      where: { branchId, isActive: true },
      orderBy: { code: "asc" },
      include: {
        tableSessions: {
          where: { status: { notIn: ["SERVIDO", "RECHAZADO", "LIBERADA"] } },
          orderBy: { startedAt: "desc" },
          take: 1,
          include: { order: true },
        },
        orders: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    });
    return {
      connected: true,
      tables: tables.map((table) => {
        const session = table.tableSessions[0];
        const order = session?.order ?? table.orders[0];
        return {
          id: table.id,
          code: table.code,
          name: table.name,
          seats: table.seats,
          status: deriveTableStatus(session),
          url: tableUrl(table.code),
          activeSessionId: session?.id ?? null,
          activeSessionStatus: (session?.status as QrOrderStatus | undefined) ?? null,
          activeOrderId: order?.id ?? null,
          activeOrderTotal: order ? numberValue(order.total) : null,
          customerName: session?.customerName ?? null,
          customerPhone: session?.customerPhone ?? null,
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
        activeSessionId: null,
        activeSessionStatus: null,
        activeOrderId: null,
        activeOrderTotal: null,
        customerName: null,
        customerPhone: null,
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
  for (const path of ["/tables", "/tables/history", "/order", "/pos", "/kds", "/beverages", "/customer-display", "/audit"]) {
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
    const sessionId = `table_session_${crypto.randomUUID()}`;

    await prisma.$transaction(async (tx) => {
      await tx.tableSession.create({
        data: {
          id: sessionId,
          tableId: table.id,
          status: "PENDIENTE_CAJA",
          customerName: input.customerName?.trim() || null,
          customerPhone: input.customerPhone?.trim() || null,
          notes: input.notes?.trim() || null,
        },
      });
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
      await tx.tableSession.update({ where: { id: sessionId }, data: { orderId } });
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

    await Promise.all([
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

    await logQrEvent("qr.session.started", { entityName: "TableSession", sessionId, orderId, tableId: table.id, tableCode: table.code });
    await logQrEvent("qr.order.submitted", { entityName: "Order", sessionId, orderId, tableId: table.id, tableCode: table.code, total: subtotal, source: "QR_ORDER", status: "PENDIENTE_CAJA" });

    revalidateQrFlow();
    return { ok: true, message: `Pedido enviado desde ${table.name}. Paga en caja para sumar puntos.`, orderId };
  } catch (error) {
    console.error("QR order failed", error);
    return { ok: false, message: "No pudimos enviar el pedido. Intenta de nuevo en caja." };
  }
}

async function createOperationalTickets(orderId: string) {
  const prisma = getPrisma();
  const existing = await prisma.kitchenTicket.findMany({ where: { orderId } });
  if (existing.length > 0) return false;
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
  ]);
  return true;
}

export async function updateQrOrderStatus(input: { orderId: string; action: "ACCEPT" | "REJECT" | "MARK_PAID" | "SEND_TO_KITCHEN"; userId: string }): Promise<QrActionResult> {
  try {
    const prisma = getPrisma();
    const order = await prisma.order.findUnique({ where: { id: input.orderId }, include: { payments: true, tableSession: true } });
    if (!order) return { ok: false, message: "Pedido no encontrado." };
    const session = order.tableSession;
    if (!session) return { ok: false, message: "Pedido QR sin sesión de mesa." };
    if (session.status === "RECHAZADO") return { ok: false, message: "No puedes operar un pedido rechazado." };
    if (input.action === "REJECT") {
      if (session.status === "EN_PREPARACION" || session.status === "LISTO" || session.status === "SERVIDO") return { ok: false, message: "No puedes rechazar un pedido ya enviado a preparación." };
      await prisma.order.update({ where: { id: order.id }, data: { status: "CANCELLED", notes: `${order.notes ?? ""} · Rechazado en POS`.trim() } });
      await prisma.tableSession.update({ where: { id: session.id }, data: { status: "RECHAZADO", closedAt: new Date() } });
      await logQrEvent("qr.order.rejected", { entityName: "Order", sessionId: session.id, orderId: order.id, status: "RECHAZADO" }, input.userId);
      revalidateQrFlow();
      return { ok: true, message: "Pedido QR rechazado." };
    }
    if (input.action === "MARK_PAID") {
      if (session.status !== "ACEPTADO" && session.status !== "PAGADO" && session.status !== "EN_PREPARACION") return { ok: false, message: "Primero acepta el pedido en caja." };
      const payment = order.payments[0];
      if (payment) await prisma.payment.update({ where: { id: payment.id }, data: { status: "VERIFIED" } });
      if (session.status !== "EN_PREPARACION") await prisma.tableSession.update({ where: { id: session.id }, data: { status: "PAGADO" } });
      await awardSalePointsForVerifiedOrder(order.id);
      await logQrEvent("qr.order.paid", { entityName: "Order", sessionId: session.id, orderId: order.id, payment: "VERIFIED" }, input.userId);
      revalidateQrFlow();
      return { ok: true, message: "Pedido QR marcado como pagado." };
    }
    if (input.action === "SEND_TO_KITCHEN") {
      if (session.status !== "ACEPTADO" && session.status !== "PAGADO") return { ok: false, message: "Primero acepta el pedido antes de enviarlo a cocina/barra." };
      const created = await createOperationalTickets(order.id);
      if (!created) return { ok: false, message: "Este pedido ya fue enviado a cocina/barra." };
      await prisma.tableSession.update({ where: { id: session.id }, data: { status: "EN_PREPARACION" } });
      await prisma.order.update({ where: { id: order.id }, data: { status: "PENDING" } });
      await logQrEvent("qr.order.sent_to_kitchen", { entityName: "Order", sessionId: session.id, orderId: order.id, status: "EN_PREPARACION" }, input.userId);
      revalidateQrFlow();
      return { ok: true, message: "Pedido enviado a cocina/barra." };
    }
    if (session.status !== "PENDIENTE_CAJA") return { ok: false, message: "Este pedido ya fue aceptado o resuelto." };
    await prisma.tableSession.update({ where: { id: session.id }, data: { status: "ACEPTADO" } });
    await logQrEvent("qr.order.accepted", { entityName: "Order", sessionId: session.id, orderId: order.id, status: "ACEPTADO" }, input.userId);
    revalidateQrFlow();
    return { ok: true, message: "Pedido QR aceptado por caja." };
  } catch (error) {
    console.error("QR order status failed", error);
    return { ok: false, message: "No se pudo actualizar el pedido QR." };
  }
}

export async function releaseTableSession(input: { sessionId: string; userId: string; role: string }): Promise<QrActionResult> {
  try {
    const prisma = getPrisma();
    const session = await prisma.tableSession.findUnique({ where: { id: input.sessionId }, include: { order: true, table: true } });
    if (!session) return { ok: false, message: "Sesión no encontrada." };
    const resolved = session.status === "SERVIDO" || session.status === "RECHAZADO";
    const privileged = input.role === "OWNER" || input.role === "ADMIN";
    if (!resolved && !privileged) return { ok: false, message: "No puedes liberar una mesa con pedido activo sin resolver." };
    await prisma.tableSession.update({ where: { id: session.id }, data: { status: "SERVIDO", closedAt: new Date() } });
    if (session.orderId) await prisma.order.update({ where: { id: session.orderId }, data: { status: "DELIVERED" } });
    await logQrEvent("qr.table.released", { entityName: "TableSession", sessionId: session.id, orderId: session.orderId, tableCode: session.table.code, status: "SERVIDO" }, input.userId);
    revalidateQrFlow();
    return { ok: true, message: `${session.table.name} liberada.` };
  } catch (error) {
    console.error("QR table release failed", error);
    return { ok: false, message: "No se pudo liberar la mesa." };
  }
}

export async function loadQrTicketSnapshot(orderId: string): Promise<QrTicketSnapshot> {
  try {
    const prisma = getPrisma();
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        table: true,
        tableSession: true,
        items: true,
        printJobs: true,
      },
    });
    if (!order) return { connected: true, order: null };
    const payload = order.printJobs[0]?.payload as { loyaltyQrUrl?: string; reviewQrUrl?: string } | undefined;
    return {
      connected: true,
      order: {
        id: order.id,
        status: order.status,
        qrStatus: (order.tableSession?.status as QrOrderStatus | undefined) ?? null,
        tableName: order.table?.name ?? "Mesa",
        customerName: order.tableSession?.customerName ?? null,
        notes: order.tableSession?.notes ?? order.notes,
        total: numberValue(order.total),
        items: order.items.map((item) => ({ name: item.nameSnapshot, quantity: item.quantity, unitPrice: numberValue(item.unitPrice), total: numberValue(item.total), notes: item.notes })),
        loyaltyQrUrl: payload?.loyaltyQrUrl ?? `/club?order=${order.id}`,
        reviewQrUrl: payload?.reviewQrUrl ?? `/reviews?order=${order.id}`,
      },
    };
  } catch (error) {
    console.error("QR ticket fallback", error);
    return { connected: false, order: null };
  }
}

export async function loadQrHistorySnapshot(): Promise<QrHistorySnapshot> {
  try {
    const prisma = getPrisma();
    const [tables, sessions] = await Promise.all([
      prisma.diningTable.findMany({ where: { branchId }, orderBy: { code: "asc" } }),
      prisma.tableSession.findMany({ orderBy: { startedAt: "desc" }, take: 120, include: { table: true, order: true } }),
    ]);
    return {
      connected: true,
      tables: tables.map((table) => ({ id: table.id, code: table.code, name: table.name })),
      rows: sessions.map((session) => ({
        sessionId: session.id,
        tableName: session.table.name,
        orderId: session.orderId,
        status: session.status as QrOrderStatus,
        customerName: session.customerName,
        customerPhone: session.customerPhone,
        total: session.order ? numberValue(session.order.total) : null,
        startedAt: session.startedAt.toISOString(),
        closedAt: session.closedAt?.toISOString() ?? null,
      })),
    };
  } catch (error) {
    console.error("QR history fallback", error);
    return { connected: false, tables: [], rows: [] };
  }
}
