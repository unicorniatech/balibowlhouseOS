"use client";

import { useState, useTransition } from "react";
import { LockKeyhole, ReceiptText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PermissionGate } from "@/components/shell/session-shell";
import { useActiveSession } from "@/store/session-store";
import { closeCashShift } from "@/server/actions/cash-shift-service";

function money(value: number) {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value);
}

export function CashShiftCloseForm({ cashShiftId, expectedCash, isClosed }: { cashShiftId: string; expectedCash: number; isClosed: boolean }) {
  const { user } = useActiveSession();
  const [countedAmount, setCountedAmount] = useState(expectedCash.toFixed(2));
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const counted = Number(countedAmount || 0);
  const variance = counted - expectedCash;

  function submit() {
    setMessage(null);
    startTransition(async () => {
      const result = await closeCashShift({ cashShiftId, countedAmount: counted, notes, userId: user.id });
      setMessage(result.message);
    });
  }

  if (isClosed) {
    return <div className="rounded-md border border-border bg-muted/30 p-3 text-sm text-muted-foreground">Este turno ya está cerrado.</div>;
  }

  return (
    <PermissionGate permission="cashShift.close">
      <div className="grid gap-3">
        <div className="rounded-md border border-border p-3">
          <p className="text-xs text-muted-foreground">Efectivo esperado</p>
          <p className="font-mono text-2xl font-semibold">{money(expectedCash)}</p>
        </div>
        <label className="grid gap-1 text-sm">
          <span>Efectivo contado</span>
          <input className="h-10 rounded-md border border-border bg-background px-3 font-mono" type="number" min="0" step="0.01" value={countedAmount} onChange={(event) => setCountedAmount(event.target.value)} />
        </label>
        <div className="rounded-md border border-border p-3">
          <p className="text-xs text-muted-foreground">Diferencia calculada</p>
          <p className={variance === 0 ? "font-mono text-xl font-semibold" : "font-mono text-xl font-semibold text-destructive"}>{money(variance)}</p>
        </div>
        <label className="grid gap-1 text-sm">
          <span>Observaciones de cierre</span>
          <textarea className="min-h-20 rounded-md border border-border bg-background px-3 py-2" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Ej. Retiro a caja fuerte, diferencia por cambio..." />
        </label>
        <Button type="button" onClick={submit} disabled={isPending} data-testid="close-cash-shift">
          <ReceiptText className="size-4" />
          {isPending ? "Cerrando..." : "Cerrar turno"}
        </Button>
        {message ? <div className="rounded-md border border-border bg-muted/30 p-3 text-sm">{message}</div> : null}
      </div>
    </PermissionGate>
  );
}

export function CashShiftBlockedAction() {
  return (
    <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
      <LockKeyhole className="mr-1 inline size-4" />
      No tienes permiso para cerrar caja.
    </div>
  );
}
