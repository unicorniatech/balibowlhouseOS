"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowLeft, Banknote, ChefHat, CupSoda, Printer, ReceiptText, WalletCards } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { type PersistedOperationalSnapshot } from "@/server/actions/operational-persistence";
import { formatMxCurrency, usePosStore } from "@/store/pos-store";

type OperationalCutProps = {
  initialSnapshot?: PersistedOperationalSnapshot | null;
  demoMode?: boolean;
};

export function OperationalCut({ initialSnapshot, demoMode }: OperationalCutProps) {
  const { orders, stationTickets, printJobs, cashShift, hydratePersistedSnapshot, persistenceMode, seedDemoOrder, setPersistenceResult } =
    usePosStore();
  const seededDemoRef = useRef(false);

  useEffect(() => {
    if (initialSnapshot) {
      hydratePersistedSnapshot(initialSnapshot);
      return;
    }
    setPersistenceResult("error", "Error DB; se conserva operación local/offline.");
  }, [hydratePersistedSnapshot, initialSnapshot, setPersistenceResult]);

  useEffect(() => {
    if (!demoMode || seededDemoRef.current) return;
    seededDemoRef.current = true;
    seedDemoOrder("verified");
  }, [demoMode, seedDemoOrder]);

  const cashSales = orders
    .filter((order) => order.payment.method === "CASH" && order.payment.status === "VERIFIED")
    .reduce((total, order) => total + order.total, 0);
  const speiSales = orders
    .filter((order) => order.payment.method === "SPEI_TRANSFER" && order.payment.status === "VERIFIED")
    .reduce((total, order) => total + order.total, 0);
  const kitchenTickets = stationTickets.filter((ticket) => ticket.station === "KITCHEN").length;
  const beverageTickets = stationTickets.filter((ticket) => ticket.station === "BEVERAGE").length;
  const queuedPrints = printJobs.filter((job) => job.status === "QUEUED").length;
  const displayPersistenceMode = initialSnapshot === null && persistenceMode !== "prisma" ? "error" : persistenceMode;

  const metrics = [
    { label: "Ventas efectivo", value: formatMxCurrency(cashSales), icon: Banknote },
    { label: "Ventas SPEI", value: formatMxCurrency(speiSales), icon: WalletCards },
    { label: "Pedidos totales", value: String(orders.length), icon: ReceiptText },
    { label: "Tickets cocina", value: String(kitchenTickets), icon: ChefHat },
    { label: "Tickets barra", value: String(beverageTickets), icon: CupSoda },
    { label: "Prints en cola", value: String(queuedPrints), icon: Printer },
  ];

  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <Link href="/reports" className={buttonVariants({ variant: "ghost", className: "w-fit" })}>
              <ArrowLeft className="size-4" />
              Volver
            </Link>
            <div>
              <p className="text-xs text-muted-foreground">Phase 1C · Corte operativo</p>
              <h1 className="text-3xl font-semibold tracking-normal">Corte operativo</h1>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={displayPersistenceMode === "prisma" ? "default" : displayPersistenceMode === "error" ? "destructive" : "outline"}>
              {displayPersistenceMode === "prisma" ? "DB conectada" : displayPersistenceMode === "error" ? "Error DB" : "Offline local"}
            </Badge>
            <Badge variant="secondary">{cashShift?.status === "OPEN" ? "Caja abierta" : "Caja cerrada"}</Badge>
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {metrics.map(({ label, value, icon: Icon }) => (
            <Card key={label}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
                <Icon className="size-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="font-mono text-3xl font-semibold">{value}</div>
              </CardContent>
            </Card>
          ))}
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Pedidos recientes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {orders.length === 0 ? (
                <p className="text-sm text-muted-foreground">No hay pedidos persistidos o locales.</p>
              ) : (
                orders.slice(0, 8).map((order) => (
                  <div key={order.id} className="flex items-center justify-between rounded-md border border-border p-3">
                    <div>
                      <p className="font-medium">#{order.id.slice(-8)}</p>
                      <p className="text-xs text-muted-foreground">
                        {order.payment.method} · {order.payment.status}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono">{formatMxCurrency(order.total)}</p>
                      <Badge variant="outline">{order.status}</Badge>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Cola operativa</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {stationTickets.length === 0 ? (
                <p className="text-sm text-muted-foreground">No hay tickets de estación.</p>
              ) : (
                stationTickets.slice(0, 8).map((ticket) => (
                  <div key={ticket.id} className="flex items-center justify-between rounded-md border border-border p-3">
                    <div>
                      <p className="font-medium">{ticket.station === "KITCHEN" ? "Cocina" : "Barra"}</p>
                      <p className="text-xs text-muted-foreground">{ticket.items.map((item) => item.name).join(", ")}</p>
                    </div>
                    <Badge>{ticket.status}</Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}
