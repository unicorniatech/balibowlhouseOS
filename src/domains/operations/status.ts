import type { OperationalStatus } from "@/store/pos-store";

export const operationalStatuses: OperationalStatus[] = ["PENDING", "PREPARING", "READY", "DELIVERED"];

export const statusLabel: Record<OperationalStatus, string> = {
  PENDING: "Pendiente",
  PREPARING: "Preparando",
  READY: "Listo",
  DELIVERED: "Entregado",
};

export const statusTone: Record<OperationalStatus, string> = {
  PENDING: "border-border bg-secondary text-secondary-foreground",
  PREPARING: "border-amber-400/30 bg-amber-400/10 text-amber-100",
  READY: "border-primary/40 bg-primary/15 text-primary",
  DELIVERED: "border-emerald-400/30 bg-emerald-400/10 text-emerald-100",
};

export const nextStatus: Record<OperationalStatus, OperationalStatus> = {
  PENDING: "PREPARING",
  PREPARING: "READY",
  READY: "DELIVERED",
  DELIVERED: "DELIVERED",
};
