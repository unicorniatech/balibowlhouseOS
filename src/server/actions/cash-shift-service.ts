"use server";

import { revalidatePath } from "next/cache";
import { getPrisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/server/actions/audit-service";

const branchId = "branch_balibowlhouse_centro";

export type CashShiftMovementRow = {
  id: string;
  type: string;
  amount: number;
  notes: string | null;
  userName: string;
  paymentReference: string | null;
  createdAt: string;
};

export type CashShiftSnapshot = {
  connected: boolean;
  shift: {
    id: string;
    openedBy: string;
    closedBy: string | null;
    openedAt: string;
    closedAt: string | null;
    openingAmount: number;
    expectedAmount: number;
    countedAmount: number | null;
    varianceAmount: number | null;
    notes: string | null;
  };
  totals: {
    cashSales: number;
    speiSales: number;
    mercadoPagoSales: number;
    cashIn: number;
    cashOut: number;
    refunds: number;
    expectedCash: number;
  };
  movements: CashShiftMovementRow[];
};

export type CloseCashShiftResult = {
  ok: boolean;
  message: string;
};

function numberValue(value: unknown) {
  return Number(value ?? 0);
}

function fallbackSnapshot(): CashShiftSnapshot {
  return {
    connected: false,
    shift: {
      id: "shift_fallback",
      openedBy: "Sofi Caja",
      closedBy: null,
      openedAt: new Date().toISOString(),
      closedAt: null,
      openingAmount: 1500,
      expectedAmount: 2840,
      countedAmount: null,
      varianceAmount: null,
      notes: "Fallback local.",
    },
    totals: {
      cashSales: 1340,
      speiSales: 820,
      mercadoPagoSales: 460,
      cashIn: 0,
      cashOut: 0,
      refunds: 0,
      expectedCash: 2840,
    },
    movements: [
      {
        id: "movement_fallback_opening",
        type: "OPENING",
        amount: 1500,
        notes: "Fondo inicial mock",
        userName: "Sofi Caja",
        paymentReference: null,
        createdAt: new Date().toISOString(),
      },
    ],
  };
}

async function calculateShiftSnapshot(shiftId?: string): Promise<CashShiftSnapshot> {
  const prisma = getPrisma();
  const shift = await prisma.cashShift.findFirst({
    where: shiftId ? { id: shiftId } : { branchId },
    orderBy: { openedAt: "desc" },
    include: {
      openedBy: true,
      closedBy: true,
      movements: {
        orderBy: { createdAt: "desc" },
        include: { user: true, payment: true },
      },
    },
  });

  if (!shift) return fallbackSnapshot();

  const [speiPayments, mercadoPagoPayments] = await Promise.all([
    prisma.payment.findMany({
      where: {
        method: "SPEI_TRANSFER",
        status: "VERIFIED",
        createdAt: { gte: shift.openedAt, lte: shift.closedAt ?? new Date() },
      },
    }),
    prisma.payment.findMany({
      where: {
        method: "MERCADO_PAGO",
        status: "VERIFIED",
        createdAt: { gte: shift.openedAt, lte: shift.closedAt ?? new Date() },
      },
    }),
  ]);

  const cashSales = shift.movements.filter((movement) => movement.type === "SALE_CASH").reduce((total, movement) => total + numberValue(movement.amount), 0);
  const cashIn = shift.movements.filter((movement) => movement.type === "CASH_IN").reduce((total, movement) => total + numberValue(movement.amount), 0);
  const cashOut = shift.movements.filter((movement) => movement.type === "CASH_OUT").reduce((total, movement) => total + numberValue(movement.amount), 0);
  const refunds = shift.movements.filter((movement) => movement.type === "REFUND").reduce((total, movement) => total + numberValue(movement.amount), 0);
  const expectedCash = numberValue(shift.openingAmount) + cashSales + cashIn - cashOut - refunds;

  return {
    connected: true,
    shift: {
      id: shift.id,
      openedBy: shift.openedBy.name,
      closedBy: shift.closedBy?.name ?? null,
      openedAt: shift.openedAt.toISOString(),
      closedAt: shift.closedAt?.toISOString() ?? null,
      openingAmount: numberValue(shift.openingAmount),
      expectedAmount: numberValue(shift.expectedAmount ?? expectedCash),
      countedAmount: shift.countedAmount === null ? null : numberValue(shift.countedAmount),
      varianceAmount: shift.varianceAmount === null ? null : numberValue(shift.varianceAmount),
      notes: shift.notes,
    },
    totals: {
      cashSales,
      speiSales: speiPayments.reduce((total, payment) => total + numberValue(payment.amount), 0),
      mercadoPagoSales: mercadoPagoPayments.reduce((total, payment) => total + numberValue(payment.amount), 0),
      cashIn,
      cashOut,
      refunds,
      expectedCash,
    },
    movements: shift.movements.map((movement) => ({
      id: movement.id,
      type: movement.type,
      amount: numberValue(movement.amount),
      notes: movement.notes,
      userName: movement.user.name,
      paymentReference: movement.payment?.reference ?? null,
      createdAt: movement.createdAt.toISOString(),
    })),
  };
}

export async function loadCashShiftSnapshot(): Promise<CashShiftSnapshot> {
  try {
    return await calculateShiftSnapshot();
  } catch (error) {
    console.error("Cash shift snapshot fallback", error);
    return fallbackSnapshot();
  }
}

export async function closeCashShift(input: { cashShiftId: string; countedAmount: number; notes?: string; userId: string }): Promise<CloseCashShiftResult> {
  if (!Number.isFinite(input.countedAmount) || input.countedAmount < 0) {
    return { ok: false, message: "Captura un efectivo contado válido." };
  }

  try {
    const prisma = getPrisma();
    const current = await calculateShiftSnapshot(input.cashShiftId);
    if (current.shift.closedAt) return { ok: false, message: "Este turno ya está cerrado." };

    const expected = current.totals.expectedCash;
    const variance = Number((input.countedAmount - expected).toFixed(2));

    await prisma.$transaction(async (tx) => {
      await tx.cashShift.update({
        where: { id: input.cashShiftId },
        data: {
          closedById: input.userId,
          expectedAmount: expected,
          countedAmount: input.countedAmount,
          varianceAmount: variance,
          closedAt: new Date(),
          notes: input.notes?.trim() || null,
        },
      });

      await tx.cashMovement.create({
        data: {
          cashShiftId: input.cashShiftId,
          userId: input.userId,
          type: "CLOSING",
          amount: input.countedAmount,
          notes: "Cierre de turno.",
        },
      });

      if (variance !== 0) {
        await tx.cashMovement.create({
          data: {
            cashShiftId: input.cashShiftId,
            userId: input.userId,
            type: variance > 0 ? "CASH_IN" : "CASH_OUT",
            amount: Math.abs(variance),
            notes: `Diferencia de cierre: ${variance.toFixed(2)}`,
          },
        });
      }
    });

    await recordAuditLog({
      userId: input.userId,
      action: "CASH_SHIFT_CLOSED",
      module: "CASH_SHIFT",
      entityName: "CashShift",
      entityId: input.cashShiftId,
      after: { expected, counted: input.countedAmount, variance },
    });

    ["/cash-shift", "/audit", "/reports/operational-cut"].forEach((path) => revalidatePath(path));
    return { ok: true, message: `Turno cerrado. Diferencia: ${variance.toFixed(2)} MXN.` };
  } catch (error) {
    console.error("Close cash shift failed", error);
    return { ok: false, message: "No se pudo cerrar el turno. Revisa la conexión DB." };
  }
}
