"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowLeft, CheckCircle2, Clock, CookingPot, CupSoda, HandPlatter } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { statusLabel, statusTone } from "@/domains/operations/status";
import { type PersistedOperationalSnapshot } from "@/server/actions/operational-persistence";
import { formatMxCurrency, type OperationalStatus, usePosStore } from "@/store/pos-store";

const customerSteps: OperationalStatus[] = ["PENDING", "PREPARING", "READY", "DELIVERED"];

type CustomerDisplayProps = {
  demoMode?: boolean;
  initialSnapshot?: PersistedOperationalSnapshot | null;
};

export function CustomerDisplay({ demoMode, initialSnapshot }: CustomerDisplayProps) {
  const {
    orders,
    stationTickets,
    tables,
    markOrderDelivered,
    seedDemoOrder,
    resetDemo,
    hydratePersistedSnapshot,
    setPersistenceResult,
    persistenceMode,
    lastPersistenceMessage,
  } = usePosStore();
  const seededDemoRef = useRef(false);
  const visibleOrders = orders.filter((order) => order.source !== "QR_ORDER" || (order.qrStatus !== "PENDIENTE_CAJA" && order.qrStatus !== "RECHAZADO"));
  const activeOrders = visibleOrders.filter((order) => order.status !== "DELIVERED");
  const preparingOrders = visibleOrders.filter((order) => order.status === "PENDING" || order.status === "PREPARING");
  const readyOrders = visibleOrders.filter((order) => order.status === "READY");
  const deliveredOrders = visibleOrders.filter((order) => order.status === "DELIVERED");
  const displayPersistenceMode = initialSnapshot === null && persistenceMode !== "prisma" ? "error" : persistenceMode;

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

  async function enterFullscreen() {
    await document.documentElement.requestFullscreen?.();
  }

  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6" data-testid="customer-display">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
        <header className="flex flex-col gap-4 border-b border-border pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <Link href="/" className={buttonVariants({ variant: "ghost", className: "w-fit" })}>
              <ArrowLeft className="size-4" />
              Volver
            </Link>
            <div>
              <p className="text-xs text-muted-foreground">Phase 1B · Pantalla clientes</p>
              <h1 className="text-3xl font-semibold tracking-normal md:text-5xl">BaliBowlHouse</h1>
              <p className="mt-2 text-sm text-muted-foreground">Sigue tu orden mientras cocina y barra avanzan en paralelo.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" onClick={() => seedDemoOrder("verified")}>
              Cargar demo
            </Button>
            <Button type="button" onClick={enterFullscreen}>
              Modo fullscreen
            </Button>
            <Badge variant={displayPersistenceMode === "prisma" ? "default" : displayPersistenceMode === "error" ? "destructive" : "outline"}>
              {displayPersistenceMode === "prisma" ? "DB conectada" : displayPersistenceMode === "error" ? "Error DB" : "Offline local"}
            </Badge>
            <Button type="button" variant="ghost" onClick={resetDemo}>
              Reiniciar
            </Button>
          </div>
        </header>
        {lastPersistenceMessage ? (
          <div className="rounded-md border border-border bg-card px-4 py-3 text-xs text-muted-foreground">{lastPersistenceMessage}</div>
        ) : null}

        <section className="grid gap-4 lg:grid-cols-2">
          <Card className="min-h-[260px]">
            <CardHeader>
              <CardTitle className="text-3xl tracking-normal">Preparando</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {preparingOrders.length === 0 ? (
                <p className="text-sm text-muted-foreground">Sin pedidos en preparación.</p>
              ) : (
                preparingOrders.map((order) => (
                  <div key={order.id} className="rounded-md border border-border bg-secondary/40 p-5">
                    <p className="font-mono text-5xl font-semibold">#{order.id.slice(-4)}</p>
                    <p className="mt-3 text-sm text-muted-foreground">{statusLabel[order.status]}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="min-h-[260px] border-primary/40">
            <CardHeader>
              <CardTitle className="text-3xl tracking-normal text-primary">Listos</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {readyOrders.length === 0 ? (
                <p className="text-sm text-muted-foreground">Los pedidos listos aparecerán aquí.</p>
              ) : (
                readyOrders.map((order) => (
                  <div key={order.id} className="rounded-md border border-primary/40 bg-primary/15 p-5">
                    <p className="font-mono text-5xl font-semibold text-primary">#{order.id.slice(-4)}</p>
                    <p className="mt-3 text-sm text-primary">Pasa por tu pedido</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-3 md:grid-cols-4">
          {customerSteps.map((status) => (
            <Card key={status}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">{statusLabel[status]}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-semibold">{visibleOrders.filter((order) => order.status === status).length}</div>
              </CardContent>
            </Card>
          ))}
        </section>

        <section className="grid gap-4 lg:grid-cols-[1fr_340px]">
          <div className="grid gap-4 md:grid-cols-2">
            {activeOrders.length === 0 ? (
              <Card className="md:col-span-2">
                <CardContent className="p-8 text-center text-sm text-muted-foreground">
                  No hay pedidos activos. Carga demo o crea una orden desde POS.
                </CardContent>
              </Card>
            ) : (
              activeOrders.map((order) => {
                const table = tables.find((item) => item.id === order.tableId);
                const tickets = stationTickets.filter((ticket) => ticket.orderId === order.id);
                return (
                  <Card key={order.id} className="overflow-hidden">
                    <CardHeader className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <CardTitle>Orden #{order.id.slice(-6)}</CardTitle>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {table?.label ?? "Mesa"} · {formatMxCurrency(order.total)}
                          </p>
                        </div>
                        <Badge className={statusTone[order.status]}>{statusLabel[order.status]}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-4 gap-2">
                        {customerSteps.map((status) => {
                          const activeIndex = customerSteps.indexOf(order.status);
                          const stepIndex = customerSteps.indexOf(status);
                          const isActive = stepIndex <= activeIndex;
                          return (
                            <div
                              key={status}
                              className={`rounded-md border px-2 py-3 text-center text-[11px] ${
                                isActive ? "border-primary/40 bg-primary/10 text-primary" : "border-border text-muted-foreground"
                              }`}
                            >
                              {statusLabel[status]}
                            </div>
                          );
                        })}
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {tickets.map((ticket) => (
                          <div key={ticket.id} className="rounded-md border border-border p-3">
                            <div className="flex items-center gap-2">
                              {ticket.station === "KITCHEN" ? <CookingPot className="size-4" /> : <CupSoda className="size-4" />}
                              <p className="font-medium">{ticket.station === "KITCHEN" ? "Cocina" : "Barra"}</p>
                            </div>
                            <p className="mt-2 text-sm text-muted-foreground">{statusLabel[ticket.status]}</p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {ticket.items.map((item) => item.name).join(", ")}
                            </p>
                          </div>
                        ))}
                      </div>
                      {order.status === "READY" ? (
                        <Button type="button" className="w-full" onClick={() => markOrderDelivered(order.id)}>
                          <HandPlatter className="size-4" />
                          Marcar entregado
                        </Button>
                      ) : null}
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Últimos entregados</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {deliveredOrders.length === 0 ? (
                <p className="text-sm text-muted-foreground">Los pedidos entregados aparecerán aquí.</p>
              ) : (
                deliveredOrders.map((order) => (
                  <div key={order.id} className="flex items-center gap-3 rounded-md border border-border p-3">
                    <CheckCircle2 className="size-4 text-primary" />
                    <div>
                      <p className="font-medium">#{order.id.slice(-6)}</p>
                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="size-3" />
                        {new Date(order.createdAt).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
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
