"use server";

import { revalidatePath } from "next/cache";
import { getPrisma } from "@/lib/prisma/client";
import { attachCustomerToOrder, awardSalePointsForVerifiedOrder } from "@/server/actions/customer-engagement";
import { consumeInventoryForPaidOrder } from "@/server/actions/inventory-service";
import type { CartItem, CashShiftState, OperationalStatus, PosOrder, PosPayment, PosPrintJob, StationTicket } from "@/store/pos-store";

type PersistenceResult = {
  ok: boolean;
  mode: "prisma" | "offline";
  message: string;
};

export type PersistedOperationalSnapshot = {
  orders: PosOrder[];
  stationTickets: StationTicket[];
  printJobs: PosPrintJob[];
  cashShift: CashShiftState | null;
};

type OperationalOrderPayload = {
  order: PosOrder;
  stationTickets: StationTicket[];
  printJob?: PosPrintJob;
  cashShift?: CashShiftState | null;
};

const defaultTenantId = "tenant_balibowlhouse";
const branchId = "branch_balibowlhouse_centro";
const cashierId = "user_cashier_mock";
const kitchenStationId = "station_kitchen_cold";
const beverageStationId = "station_beverage_01";
const printerId = "printer_cashier_mock";
const customerTemplateId = "template_customer_ticket_mock";

function prismaErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Prisma no disponible";
}

function statusToPrisma(status: OperationalStatus) {
  return status;
}

async function ensureFoundation() {
  const prisma = getPrisma();
  const tenant = await prisma.tenant.upsert({
    where: { slug: "balibowlhouse" },
    update: {},
    create: { id: defaultTenantId, name: "BaliBowlHouse", slug: "balibowlhouse", locale: "es-MX" },
  });

  await prisma.branch.upsert({
    where: { id: branchId },
    update: {},
    create: {
      id: branchId,
      tenantId: tenant.id,
      name: "BaliBowlHouse Centro",
      timezone: "America/Mexico_City",
      currency: "MXN",
    },
  });

  await prisma.user.upsert({
    where: { id: cashierId },
    update: {},
    create: {
      id: cashierId,
      tenantId: tenant.id,
      branchId,
      name: "Sofi Caja",
      email: "caja@balibowlhouse.mock",
    },
  });

  const [bowlsCategory, drinksCategory, extrasCategory] = await Promise.all(
    [
      ["category_bowls", "Poke Bowls", 1],
      ["category_drinks", "Bebidas", 2],
      ["category_extras", "Extras", 3],
    ].map(([id, name, sortOrder]) =>
      prisma.category.upsert({
        where: { id: String(id) },
        update: {},
        create: { id: String(id), branchId, name: String(name), sortOrder: Number(sortOrder) },
      }),
    ),
  );

  await Promise.all([
    prisma.kitchenStation.upsert({
      where: { id: kitchenStationId },
      update: {},
      create: { id: kitchenStationId, branchId, name: "Cocina fría", code: "KDS-COLD" },
    }),
    prisma.beverageStation.upsert({
      where: { id: beverageStationId },
      update: {},
      create: { id: beverageStationId, branchId, name: "Barra de bebidas", code: "BEV-01" },
    }),
    prisma.printer.upsert({
      where: { id: printerId },
      update: {},
      create: { id: printerId, branchId, name: "Impresora Caja Mock", kind: "THERMAL_80MM", isDefault: true },
    }),
    prisma.printTemplate.upsert({
      where: { id: customerTemplateId },
      update: {},
      create: {
        id: customerTemplateId,
        name: "Ticket cliente mock",
        type: "CUSTOMER_TICKET",
        content: "BALIBOWLHOUSE {{order.total}}",
      },
    }),
  ]);

  const categoryByProduct = new Map([
    ["bali-bowl-salmon", bowlsCategory.id],
    ["tropical-tuna", bowlsCategory.id],
    ["veggie-bali", bowlsCategory.id],
    ["matcha-limon", drinksCategory.id],
    ["agua-coco", drinksCategory.id],
    ["extra-avocado", extrasCategory.id],
  ]);

  for (const [productId, categoryId] of categoryByProduct.entries()) {
    await prisma.product.upsert({
      where: { id: productId },
      update: {},
      create: {
        id: productId,
        branchId,
        categoryId,
        name: productId
          .split("-")
          .map((word) => word[0]?.toUpperCase() + word.slice(1))
          .join(" "),
        sku: `BBH-${productId.toUpperCase()}`,
        routeTarget: productId.includes("matcha") || productId.includes("coco") ? "BEVERAGE" : "KITCHEN",
      },
    });
  }
}

async function ensureProductForItem(item: CartItem) {
  const prisma = getPrisma();
  await ensureFoundation();
  const categoryId = item.station === "Barra" ? "category_drinks" : item.name.includes("Extra") ? "category_extras" : "category_bowls";
  await prisma.product.upsert({
    where: { id: item.productId },
    update: { name: item.name, routeTarget: item.routeTarget },
    create: {
      id: item.productId,
      branchId,
      categoryId,
      name: item.name,
      description: item.name,
      sku: `BBH-${item.productId.toUpperCase()}`,
      routeTarget: item.routeTarget,
    },
  });
}

export async function persistCashShift(cashShift: CashShiftState | null): Promise<PersistenceResult> {
  if (!cashShift) return { ok: true, mode: "offline", message: "Sin turno de caja para persistir." };

  try {
    const prisma = getPrisma();
    await ensureFoundation();
    await prisma.cashShift.upsert({
      where: { id: cashShift.id },
      update: {
        closedAt: cashShift.closedAt ? new Date(cashShift.closedAt) : null,
        expectedAmount: cashShift.expectedAmount,
      },
      create: {
        id: cashShift.id,
        branchId,
        openedById: cashierId,
        openingAmount: cashShift.openingAmount,
        openedAt: new Date(cashShift.openedAt),
        closedAt: cashShift.closedAt ? new Date(cashShift.closedAt) : undefined,
        expectedAmount: cashShift.expectedAmount,
      },
    });
    await prisma.cashMovement.upsert({
      where: { id: `${cashShift.id}_opening` },
      update: {},
      create: {
        id: `${cashShift.id}_opening`,
        cashShiftId: cashShift.id,
        userId: cashierId,
        type: "OPENING",
        amount: cashShift.openingAmount,
        notes: "Apertura persistida desde POS local.",
      },
    });
    revalidatePath("/pos");
    return { ok: true, mode: "prisma", message: "CashShift persistido." };
  } catch (error) {
    return { ok: false, mode: "offline", message: prismaErrorMessage(error) };
  }
}

export async function persistOperationalOrder(payload: OperationalOrderPayload): Promise<PersistenceResult> {
  try {
    const prisma = getPrisma();
    await ensureFoundation();
    if (payload.cashShift) await persistCashShift(payload.cashShift);

    for (const item of payload.order.items) {
      await ensureProductForItem(item);
    }

    await prisma.order.upsert({
      where: { id: payload.order.id },
      update: { status: statusToPrisma(payload.order.status) },
      create: {
        id: payload.order.id,
        branchId,
        tableId: undefined,
        cashierId,
        source: "POS",
        status: statusToPrisma(payload.order.status),
        subtotal: payload.order.subtotal,
        total: payload.order.total,
        notes: `Mesa local: ${payload.order.tableId}`,
        createdAt: new Date(payload.order.createdAt),
        items: {
          create: payload.order.items.map((item) => ({
            id: `${payload.order.id}_${item.productId}`,
            productId: item.productId,
            nameSnapshot: item.name,
            quantity: item.quantity,
            unitPrice: item.price,
            total: item.price * item.quantity,
            routeTarget: item.routeTarget,
          })),
        },
        payments: {
          create: {
            id: `${payload.order.id}_payment`,
            method: payload.order.payment.method,
            status: payload.order.payment.status,
            amount: payload.order.total,
            reference: payload.order.payment.reference,
          },
        },
      },
    });

    const engagement = await attachCustomerToOrder({
      orderId: payload.order.id,
      customerName: payload.order.customerName,
      customerPhone: payload.order.customerPhone,
      total: payload.order.total,
      paymentVerified: payload.order.payment.status === "VERIFIED",
    });

    const persistedItems = await prisma.orderItem.findMany({ where: { orderId: payload.order.id } });
    for (const ticket of payload.stationTickets) {
      await prisma.kitchenTicket.upsert({
        where: { id: ticket.id },
        update: { status: statusToPrisma(ticket.status) },
        create: {
          id: ticket.id,
          orderId: payload.order.id,
          status: statusToPrisma(ticket.status),
          kitchenStationId: ticket.station === "KITCHEN" ? kitchenStationId : undefined,
          beverageStationId: ticket.station === "BEVERAGE" ? beverageStationId : undefined,
          createdAt: new Date(ticket.createdAt),
          items: {
            create: ticket.items
              .map((item) => persistedItems.find((persisted) => persisted.productId === item.productId))
              .filter((item): item is NonNullable<typeof item> => Boolean(item))
              .map((item) => ({
                id: `${ticket.id}_${item.id}`,
                orderItemId: item.id,
                status: statusToPrisma(ticket.status),
              })),
          },
        },
      });
    }

    if (payload.printJob) {
      await prisma.printJob.upsert({
        where: { id: payload.printJob.id },
        update: { status: payload.printJob.status },
        create: {
          id: payload.printJob.id,
          printerId,
          templateId: customerTemplateId,
          orderId: payload.order.id,
          status: payload.printJob.status,
          payload: {
            loyaltyQrUrl: engagement.customerId ? `/club?customer=${engagement.customerId}` : payload.printJob.loyaltyQrUrl,
            reviewQrUrl: engagement.reviewIntentId ? `/reviews?intent=${engagement.reviewIntentId}` : payload.printJob.reviewQrUrl,
            loyaltyPointsEarned: engagement.loyaltyPointsEarned ?? payload.order.loyaltyPoints,
            orderId: payload.order.id,
          },
          offlineQueuedAt: new Date(payload.printJob.createdAt),
          createdAt: new Date(payload.printJob.createdAt),
        },
      });
    }

    if (payload.order.payment.method === "CASH" && payload.cashShift) {
      await prisma.cashMovement.upsert({
        where: { id: `${payload.order.id}_cash_sale` },
        update: {},
        create: {
          id: `${payload.order.id}_cash_sale`,
          cashShiftId: payload.cashShift.id,
          userId: cashierId,
          paymentId: `${payload.order.id}_payment`,
          type: "SALE_CASH",
          amount: payload.order.total,
          notes: "Venta efectivo POS.",
        },
      });
    }

    if (payload.order.payment.status === "VERIFIED") {
      await consumeInventoryForPaidOrder(payload.order.id);
    }

    revalidatePath("/pos");
    revalidatePath("/kds");
    revalidatePath("/beverages");
    revalidatePath("/customer-display");
    revalidatePath("/reports/operational-cut");
    revalidatePath("/inventory");
    revalidatePath("/recipes");
    return { ok: true, mode: "prisma", message: "Orden persistida." };
  } catch (error) {
    return { ok: false, mode: "offline", message: prismaErrorMessage(error) };
  }
}

export async function persistPaymentVerification(orderId: string, payment: PosPayment): Promise<PersistenceResult> {
  try {
    const prisma = getPrisma();
    await ensureFoundation();
    await prisma.payment.update({
      where: { id: `${orderId}_payment` },
      data: { status: payment.status },
    });
    await prisma.paymentVerification.upsert({
      where: { paymentId: `${orderId}_payment` },
      update: { status: payment.status, verifiedAt: new Date(), verifierId: cashierId },
      create: {
        paymentId: `${orderId}_payment`,
        verifierId: cashierId,
        status: payment.status,
        notes: "SPEI confirmado manualmente por caja.",
        verifiedAt: new Date(),
      },
    });
    if (payment.status === "VERIFIED") {
      await consumeInventoryForPaidOrder(orderId);
      await awardSalePointsForVerifiedOrder(orderId);
    }
    revalidatePath("/pos");
    revalidatePath("/inventory");
    revalidatePath("/recipes");
    revalidatePath("/crm");
    revalidatePath("/loyalty");
    revalidatePath("/reviews");
    revalidatePath("/club");
    return { ok: true, mode: "prisma", message: "SPEI verificado en Prisma." };
  } catch (error) {
    return { ok: false, mode: "offline", message: prismaErrorMessage(error) };
  }
}

export async function persistStationTicketStatus(ticketId: string, status: OperationalStatus): Promise<PersistenceResult> {
  try {
    const prisma = getPrisma();
    const ticket = await prisma.kitchenTicket.update({
      where: { id: ticketId },
      data: {
        status: statusToPrisma(status),
        completedAt: status === "READY" || status === "DELIVERED" ? new Date() : undefined,
        items: { updateMany: { where: {}, data: { status: statusToPrisma(status) } } },
      },
    });
    const tickets = await prisma.kitchenTicket.findMany({ where: { orderId: ticket.orderId } });
    const orderStatus = aggregatePersistedStatus(tickets.map((item) => item.status as OperationalStatus));
    await prisma.order.update({ where: { id: ticket.orderId }, data: { status: orderStatus } });
    if (orderStatus === "READY" || orderStatus === "DELIVERED") {
      await prisma.tableSession.updateMany({
        where: { orderId: ticket.orderId },
        data: { status: orderStatus === "READY" ? "LISTO" : "SERVIDO", closedAt: orderStatus === "DELIVERED" ? new Date() : undefined },
      });
    }
    revalidatePath("/kds");
    revalidatePath("/beverages");
    revalidatePath("/customer-display");
    revalidatePath("/tables");
    return { ok: true, mode: "prisma", message: "Ticket actualizado." };
  } catch (error) {
    return { ok: false, mode: "offline", message: prismaErrorMessage(error) };
  }
}

function aggregatePersistedStatus(statuses: OperationalStatus[]): OperationalStatus {
  if (statuses.length === 0) return "PENDING";
  if (statuses.every((status) => status === "DELIVERED")) return "DELIVERED";
  if (statuses.every((status) => status === "READY" || status === "DELIVERED")) return "READY";
  if (statuses.some((status) => status === "PREPARING" || status === "READY" || status === "DELIVERED")) return "PREPARING";
  return "PENDING";
}

export async function loadOperationalSnapshot(): Promise<PersistedOperationalSnapshot | null> {
  try {
    const prisma = getPrisma();
    await ensureFoundation();
    const [orders, cashShift, printJobs] = await Promise.all([
      prisma.order.findMany({
        where: { branchId, status: { not: "CANCELLED" } },
        orderBy: { createdAt: "desc" },
        take: 25,
        include: {
          items: true,
          payments: true,
          customer: true,
          table: true,
          tableSession: true,
          kitchenTickets: { include: { items: { include: { orderItem: true } } } },
        },
      }),
      prisma.cashShift.findFirst({ where: { branchId }, orderBy: { openedAt: "desc" } }),
      prisma.printJob.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    ]);

    return {
      cashShift: cashShift
        ? {
            id: cashShift.id,
            status: cashShift.closedAt ? "CLOSED" : "OPEN",
            openingAmount: Number(cashShift.openingAmount),
            openedAt: cashShift.openedAt.toISOString(),
            closedAt: cashShift.closedAt?.toISOString(),
            expectedAmount: cashShift.expectedAmount ? Number(cashShift.expectedAmount) : undefined,
          }
        : null,
      orders: orders.map((order) => ({
        id: order.id,
          tableId: order.table?.code ?? order.notes?.replace("Mesa local: ", "") ?? "t1",
        customerId: order.customerId ?? undefined,
        customerName: order.customer?.name,
        customerPhone: order.customer?.phone ?? undefined,
        subtotal: Number(order.subtotal),
        total: Number(order.total),
        loyaltyPoints: Math.floor(Number(order.total) / 10),
        payment: {
          method: order.payments[0]?.method === "SPEI_TRANSFER" ? "SPEI_TRANSFER" : "CASH",
          status: order.payments[0]?.status === "PENDING" ? "PENDING" : order.payments[0]?.status === "MANUAL_REVIEW" ? "MANUAL_REVIEW" : "VERIFIED",
          reference: order.payments[0]?.reference ?? undefined,
        },
        status: order.status as OperationalStatus,
        source: order.source,
        qrStatus: order.tableSession?.status,
        notes: order.tableSession?.notes ?? order.notes ?? undefined,
        createdAt: order.createdAt.toISOString(),
        items: order.items.map((item) => ({
          productId: item.productId,
          name: item.nameSnapshot,
          price: Number(item.unitPrice),
          quantity: item.quantity,
          station: item.routeTarget === "BEVERAGE" ? "Barra" : "Cocina",
          routeTarget: item.routeTarget,
          loyaltyPoints: Math.round(Number(item.unitPrice) / 10),
        })),
      })),
      stationTickets: orders.flatMap((order) =>
        order.kitchenTickets.map((ticket) => ({
          id: ticket.id,
          orderId: order.id,
          station: ticket.beverageStationId ? "BEVERAGE" : "KITCHEN",
          status: ticket.status as OperationalStatus,
          createdAt: ticket.createdAt.toISOString(),
          updatedAt: (ticket.completedAt ?? ticket.createdAt).toISOString(),
          items: ticket.items.map((item) => ({
            productId: item.orderItem.productId,
            name: item.orderItem.nameSnapshot,
            price: Number(item.orderItem.unitPrice),
            quantity: item.orderItem.quantity,
            station: ticket.beverageStationId ? "Barra" : "Cocina",
            routeTarget: item.orderItem.routeTarget,
            loyaltyPoints: Math.round(Number(item.orderItem.unitPrice) / 10),
          })),
        })),
      ),
      printJobs: printJobs.map((job) => {
        const payload = job.payload as { loyaltyQrUrl?: string; reviewQrUrl?: string };
        return {
          id: job.id,
          orderId: job.orderId ?? "",
          status: job.status === "PRINTED" ? "PRINTED" : "QUEUED",
          template: "CUSTOMER_TICKET",
          loyaltyQrUrl: payload.loyaltyQrUrl ?? "https://club.mock.balibowlhouse.mx",
          reviewQrUrl: payload.reviewQrUrl ?? "https://reviews.mock.balibowlhouse.mx",
          createdAt: job.createdAt.toISOString(),
        };
      }),
    };
  } catch {
    return null;
  }
}
