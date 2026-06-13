"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { CheckCircle2, Printer, Send, XCircle } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadOperationalSnapshot } from "@/server/actions/operational-persistence";
import { updateQrOrderStatus } from "@/server/actions/qr-ordering-service";
import { formatMxCurrency, type PosOrder, usePosStore } from "@/store/pos-store";
import { useActiveSession } from "@/store/session-store";
import { cn } from "@/lib/utils";

export function QrIncomingOrders({ orders }: { orders: PosOrder[] }) {
  const { user } = useActiveSession();
  const hydratePersistedSnapshot = usePosStore((state) => state.hydratePersistedSnapshot);
  const setPersistenceResult = usePosStore((state) => state.setPersistenceResult);
  const [message, setMessage] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const qrOrders = orders.filter((order) => order.source === "QR_ORDER" || order.source === "QR");

  function runAction(orderId: string, action: "ACCEPT" | "REJECT" | "MARK_PAID" | "SEND_TO_KITCHEN") {
    setPendingId(orderId);
    setMessage(null);
    startTransition(async () => {
      const result = await updateQrOrderStatus({ orderId, action, userId: user.id });
      setMessage(result.message);
      const snapshot = await loadOperationalSnapshot();
      if (snapshot) {
        hydratePersistedSnapshot(snapshot);
        setPersistenceResult("prisma", "DB conectada; pedidos QR actualizados.");
      }
      setPendingId(null);
    });
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <CardTitle>Pedidos QR entrantes</CardTitle>
          <Badge variant={qrOrders.length ? "secondary" : "outline"}>{qrOrders.length} activos</Badge>
        </div>
      </CardHeader>
      <CardContent className="grid gap-3">
        {message ? <div className="rounded-md border border-border bg-muted/30 p-3 text-sm">{message}</div> : null}
        {qrOrders.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin pedidos QR pendientes. Cuando un cliente envíe desde /order aparecerá aquí.</p>
        ) : (
          qrOrders.map((order) => {
            const disabled = isPending && pendingId === order.id;
            return (
              <div key={order.id} className="grid gap-3 rounded-lg border border-border p-4 lg:grid-cols-[1fr_auto] lg:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">Orden #{order.id.slice(-8)}</p>
                    <Badge>QR</Badge>
                    <Badge variant={order.payment.status === "VERIFIED" ? "default" : "secondary"}>{order.payment.status === "VERIFIED" ? "Pagado" : "Pago en caja"}</Badge>
                    <Badge variant="outline">{order.qrStatus ?? "PENDIENTE_CAJA"}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {order.tableId.toUpperCase()} · {order.customerName ?? "Cliente mesa"} · {order.customerPhone ?? "sin teléfono"} · {formatMxCurrency(order.total)}
                  </p>
                  {order.notes ? <p className="mt-1 text-xs text-muted-foreground">{order.notes}</p> : null}
                  <p className="mt-1 text-xs text-muted-foreground">{order.items.map((item) => `${item.quantity}x ${item.name}`).join(", ")}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" size="sm" variant="secondary" disabled={disabled || order.qrStatus !== "PENDIENTE_CAJA"} onClick={() => runAction(order.id, "ACCEPT")}>
                    <CheckCircle2 className="size-4" />
                    Aceptar
                  </Button>
                  <Button type="button" size="sm" variant="secondary" disabled={disabled || (order.qrStatus !== "ACEPTADO" && order.qrStatus !== "PAGADO")} onClick={() => runAction(order.id, "SEND_TO_KITCHEN")} data-testid="send-qr-kitchen">
                    <Send className="size-4" />
                    Enviar
                  </Button>
                  <Button type="button" size="sm" disabled={disabled || order.payment.status === "VERIFIED"} onClick={() => runAction(order.id, "MARK_PAID")} data-testid="mark-qr-paid">
                    <CheckCircle2 className="size-4" />
                    Pagado
                  </Button>
                  <Link href={`/tables/ticket/${order.id}`} className={cn(buttonVariants({ size: "sm", variant: "outline" }))}>
                    <Printer className="size-4" />
                    Ticket
                  </Link>
                  <Button type="button" size="sm" variant="destructive" disabled={disabled} onClick={() => runAction(order.id, "REJECT")}>
                    <XCircle className="size-4" />
                    Rechazar
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
