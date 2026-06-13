"use server";

import { revalidatePath } from "next/cache";
import { getPrisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/server/actions/audit-service";

export type SpeiTransferRow = {
  paymentId: string;
  orderId: string;
  orderNumber: string;
  amount: number;
  reference: string | null;
  cashierName: string;
  status: string;
  verificationStatus: string | null;
  verifiedAt: string | null;
  notes: string | null;
  createdAt: string;
};

export type ReconciliationSnapshot = {
  connected: boolean;
  transfers: SpeiTransferRow[];
  counts: {
    pending: number;
    verified: number;
    rejected: number;
  };
};

export type ReconciliationResult = {
  ok: boolean;
  message: string;
};

function numberValue(value: unknown) {
  return Number(value ?? 0);
}

function fallbackSnapshot(): ReconciliationSnapshot {
  const transfers = [
    {
      paymentId: "payment_fallback_spei_pending",
      orderId: "order_fallback_01",
      orderNumber: "BBH-1042",
      amount: 420,
      reference: "SPEI-MOCK-1042",
      cashierName: "Sofi Caja",
      status: "MANUAL_REVIEW",
      verificationStatus: "MANUAL_REVIEW",
      verifiedAt: null,
      notes: "Fallback local.",
      createdAt: new Date().toISOString(),
    },
  ];
  return { connected: false, transfers, counts: { pending: 1, verified: 0, rejected: 0 } };
}

export async function loadReconciliationSnapshot(): Promise<ReconciliationSnapshot> {
  try {
    const prisma = getPrisma();
    const payments = await prisma.payment.findMany({
      where: { method: "SPEI_TRANSFER" },
      orderBy: { createdAt: "desc" },
      take: 80,
      include: {
        verification: { include: { verifier: true } },
        order: { include: { cashier: true } },
      },
    });

    const transfers = payments.map((payment) => ({
      paymentId: payment.id,
      orderId: payment.orderId,
      orderNumber: `#${payment.orderId.slice(-8)}`,
      amount: numberValue(payment.amount),
      reference: payment.reference,
      cashierName: payment.order.cashier?.name ?? "Caja mock",
      status: payment.status,
      verificationStatus: payment.verification?.status ?? null,
      verifiedAt: payment.verification?.verifiedAt?.toISOString() ?? null,
      notes: payment.verification?.notes ?? null,
      createdAt: payment.createdAt.toISOString(),
    }));

    return {
      connected: true,
      transfers,
      counts: {
        pending: transfers.filter((transfer) => transfer.status === "PENDING" || transfer.status === "MANUAL_REVIEW").length,
        verified: transfers.filter((transfer) => transfer.status === "VERIFIED").length,
        rejected: transfers.filter((transfer) => transfer.status === "REJECTED").length,
      },
    };
  } catch (error) {
    console.error("Reconciliation snapshot fallback", error);
    return fallbackSnapshot();
  }
}

export async function updateSpeiVerification(input: { paymentId: string; status: "VERIFIED" | "REJECTED"; userId: string; notes?: string }): Promise<ReconciliationResult> {
  try {
    const prisma = getPrisma();
    const payment = await prisma.payment.findUnique({ where: { id: input.paymentId }, include: { order: true } });
    if (!payment || payment.method !== "SPEI_TRANSFER") return { ok: false, message: "Transferencia SPEI no encontrada." };

    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: input.paymentId },
        data: { status: input.status },
      });
      await tx.paymentVerification.upsert({
        where: { paymentId: input.paymentId },
        update: {
          verifierId: input.userId,
          status: input.status,
          notes: input.notes?.trim() || null,
          verifiedAt: input.status === "VERIFIED" ? new Date() : null,
        },
        create: {
          paymentId: input.paymentId,
          verifierId: input.userId,
          status: input.status,
          notes: input.notes?.trim() || null,
          verifiedAt: input.status === "VERIFIED" ? new Date() : null,
        },
      });
    });

    await recordAuditLog({
      userId: input.userId,
      action: input.status === "VERIFIED" ? "SPEI_VERIFIED" : "SPEI_REJECTED",
      module: "FINANCE",
      entityName: "PaymentVerification",
      entityId: input.paymentId,
      after: { paymentId: input.paymentId, orderId: payment.orderId, status: input.status, amount: numberValue(payment.amount) },
    });

    ["/finance/reconciliation", "/audit", "/cash-shift"].forEach((path) => revalidatePath(path));
    return { ok: true, message: input.status === "VERIFIED" ? "Transferencia verificada." : "Transferencia rechazada." };
  } catch (error) {
    console.error("SPEI verification failed", error);
    return { ok: false, message: "No se pudo actualizar la conciliación SPEI." };
  }
}
