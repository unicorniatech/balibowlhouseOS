"use server";

import { revalidatePath } from "next/cache";
import { getPrisma } from "@/lib/prisma/client";

const tenantId = "tenant_balibowlhouse";
const branchId = "branch_balibowlhouse_centro";

export type AuditRow = {
  id: string;
  userName: string;
  userId: string | null;
  action: string;
  module: string;
  entityName: string;
  entityId: string | null;
  metadata: string;
  createdAt: string;
};

export type AuditSnapshot = {
  connected: boolean;
  logs: AuditRow[];
  users: Array<{ id: string; name: string }>;
  modules: string[];
  actions: string[];
};

function metadataModule(metadata: unknown, fallback: string) {
  if (metadata && typeof metadata === "object" && "module" in metadata) {
    const moduleName = (metadata as { module?: unknown }).module;
    if (typeof moduleName === "string" && moduleName.trim()) return moduleName;
  }
  return fallback;
}

export async function recordAuditLog(input: {
  userId?: string | null;
  action: string;
  module: string;
  entityName: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
  metadata?: Record<string, unknown>;
}) {
  const prisma = getPrisma();
  await prisma.auditLog.create({
    data: {
      tenantId,
      branchId,
      userId: input.userId ?? null,
      action: input.action,
      entityName: input.entityName,
      entityId: input.entityId ?? null,
      before: input.before === undefined ? undefined : JSON.parse(JSON.stringify(input.before)),
      after: input.after === undefined ? undefined : JSON.parse(JSON.stringify(input.after)),
      metadata: { module: input.module, ...(input.metadata ?? {}) },
    },
  });
  try {
    revalidatePath("/audit");
  } catch {
    // Audit writes should not fail the business action when invoked from scripts or nested flows.
  }
}

export async function loadAuditSnapshot(): Promise<AuditSnapshot> {
  try {
    const prisma = getPrisma();
    const [logs, users] = await Promise.all([
      prisma.auditLog.findMany({
        where: { tenantId },
        orderBy: { createdAt: "desc" },
        take: 150,
        include: { user: true },
      }),
      prisma.user.findMany({ where: { tenantId }, orderBy: { name: "asc" } }),
    ]);

    const rows = logs.map((log) => {
      const moduleName = metadataModule(log.metadata, log.entityName);
      return {
        id: log.id,
        userName: log.user?.name ?? "Sistema",
        userId: log.userId,
        action: log.action,
        module: moduleName,
        entityName: log.entityName,
        entityId: log.entityId,
        metadata: JSON.stringify(log.metadata ?? {}, null, 0),
        createdAt: log.createdAt.toISOString(),
      };
    });

    return {
      connected: true,
      logs: rows,
      users: users.map((user) => ({ id: user.id, name: user.name })),
      modules: Array.from(new Set(rows.map((row) => row.module))).sort(),
      actions: Array.from(new Set(rows.map((row) => row.action))).sort(),
    };
  } catch (error) {
    console.error("Audit snapshot fallback", error);
    const now = new Date().toISOString();
    const logs = [
      {
        id: "audit_fallback_cash_close",
        userName: "Oli Owner",
        userId: "user_owner_mock",
        action: "CASH_SHIFT_CLOSED",
        module: "CASH_SHIFT",
        entityName: "CashShift",
        entityId: "shift_fallback",
        metadata: "{\"module\":\"CASH_SHIFT\",\"fallback\":true}",
        createdAt: now,
      },
      {
        id: "audit_fallback_reconcile",
        userName: "Fede Finanzas",
        userId: "user_finance_mock",
        action: "SPEI_VERIFIED",
        module: "FINANCE",
        entityName: "PaymentVerification",
        entityId: "payment_fallback",
        metadata: "{\"module\":\"FINANCE\",\"fallback\":true}",
        createdAt: now,
      },
    ];
    return {
      connected: false,
      logs,
      users: [
        { id: "user_owner_mock", name: "Oli Owner" },
        { id: "user_finance_mock", name: "Fede Finanzas" },
      ],
      modules: ["CASH_SHIFT", "FINANCE"],
      actions: ["CASH_SHIFT_CLOSED", "SPEI_VERIFIED"],
    };
  }
}
