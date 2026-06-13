"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PermissionGate } from "@/components/shell/session-shell";
import { useActiveSession } from "@/store/session-store";
import { updateSpeiVerification, type SpeiTransferRow } from "@/server/actions/reconciliation-service";

function money(value: number) {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value);
}

function tone(status: string) {
  if (status === "VERIFIED") return "default";
  if (status === "REJECTED") return "destructive";
  return "secondary";
}

export function ReconciliationPanel({ transfers }: { transfers: SpeiTransferRow[] }) {
  const { user } = useActiveSession();
  const [message, setMessage] = useState<string | null>(null);
  const [pendingPaymentId, setPendingPaymentId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function reconcile(paymentId: string, status: "VERIFIED" | "REJECTED") {
    setPendingPaymentId(paymentId);
    setMessage(null);
    startTransition(async () => {
      const result = await updateSpeiVerification({ paymentId, status, userId: user.id, notes: "Conciliación manual Phase 4B." });
      setMessage(result.message);
      setPendingPaymentId(null);
    });
  }

  return (
    <div className="space-y-3">
      {message ? <div className="rounded-md border border-border bg-muted/30 p-3 text-sm">{message}</div> : null}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] text-left text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr className="border-b border-border">
              <th className="py-2 pr-3">Orden</th>
              <th className="py-2 pr-3">Referencia</th>
              <th className="py-2 pr-3">Monto</th>
              <th className="py-2 pr-3">Cajero</th>
              <th className="py-2 pr-3">Estado</th>
              <th className="py-2 pr-3">Verificado</th>
              <th className="py-2 pr-3">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {transfers.map((transfer) => {
              const disabled = isPending && pendingPaymentId === transfer.paymentId;
              const actionable = transfer.status === "PENDING" || transfer.status === "MANUAL_REVIEW";
              return (
                <tr key={transfer.paymentId} className="border-b border-border/70 align-top">
                  <td className="py-3 pr-3">
                    <p className="font-medium">{transfer.orderNumber}</p>
                    <p className="font-mono text-xs text-muted-foreground">{transfer.orderId}</p>
                  </td>
                  <td className="py-3 pr-3 font-mono text-xs">{transfer.reference ?? "-"}</td>
                  <td className="py-3 pr-3 font-mono">{money(transfer.amount)}</td>
                  <td className="py-3 pr-3">{transfer.cashierName}</td>
                  <td className="py-3 pr-3"><Badge variant={tone(transfer.status)}>{transfer.status}</Badge></td>
                  <td className="py-3 pr-3 text-muted-foreground">{transfer.verifiedAt ? new Date(transfer.verifiedAt).toLocaleString("es-MX") : transfer.notes ?? "Pendiente"}</td>
                  <td className="py-3 pr-3">
                    <PermissionGate permission="finance.reconcile" fallback={<span className="text-sm text-destructive">No tienes permiso</span>}>
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="secondary" disabled={!actionable || disabled} onClick={() => reconcile(transfer.paymentId, "VERIFIED")} data-testid="verify-spei">
                          <CheckCircle2 className="size-4" />
                          Verificar
                        </Button>
                        <Button size="sm" variant="destructive" disabled={!actionable || disabled} onClick={() => reconcile(transfer.paymentId, "REJECTED")}>
                          <XCircle className="size-4" />
                          Rechazar
                        </Button>
                      </div>
                    </PermissionGate>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
