"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowLeft, Clock, CookingPot, CupSoda, PackageCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { nextStatus, operationalStatuses, statusLabel, statusTone } from "@/domains/operations/status";
import { persistStationTicketStatus, type PersistedOperationalSnapshot } from "@/server/actions/operational-persistence";
import { formatMxCurrency, type StationTicket, usePosStore } from "@/store/pos-store";

type StationDisplayProps = {
  station: StationTicket["station"];
  title: string;
  description: string;
  demoMode?: boolean;
  initialSnapshot?: PersistedOperationalSnapshot | null;
};

function StationIcon({ station }: { station: StationTicket["station"] }) {
  return station === "KITCHEN" ? <CookingPot className="size-5" /> : <CupSoda className="size-5" />;
}

function persistenceLabel(mode: "local" | "prisma" | "error") {
  if (mode === "prisma") return "DB conectada";
  if (mode === "error") return "Error DB";
  return "Offline local";
}

export function StationDisplay({ station, title, description, demoMode, initialSnapshot }: StationDisplayProps) {
  const {
    orders,
    stationTickets,
    updateStationTicketStatus,
    seedDemoOrder,
    resetDemo,
    hydratePersistedSnapshot,
    setPersistenceResult,
    lastPersistenceMessage,
    persistenceMode,
  } = usePosStore();
  const seededDemoRef = useRef(false);
  const tickets = stationTickets.filter((ticket) => ticket.station === station);
  const activeTickets = tickets.filter((ticket) => ticket.status !== "DELIVERED");
  const doneTickets = tickets.filter((ticket) => ticket.status === "DELIVERED");
  const displayPersistenceMode = initialSnapshot === null && persistenceMode !== "prisma" ? "error" : persistenceMode;

  function orderFor(ticket: StationTicket) {
    return orders.find((order) => order.id === ticket.orderId);
  }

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

  async function updateStatus(ticketId: string, status: StationTicket["status"]) {
    updateStationTicketStatus(ticketId, status);
    const result = await persistStationTicketStatus(ticketId, status);
    setPersistenceResult(result.mode === "prisma" ? "prisma" : "error", result.message);
  }

  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6" data-testid={`${station.toLowerCase()}-display`}>
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
        <header className="flex flex-col gap-4 border-b border-border pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <Link href="/" className={buttonVariants({ variant: "ghost", className: "w-fit" })}>
              <ArrowLeft className="size-4" />
              Volver
            </Link>
            <div className="flex items-center gap-3">
              <div className="grid size-11 place-items-center rounded-md bg-primary text-primary-foreground">
                <StationIcon station={station} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Phase 1B · RoutingRule mock</p>
                <h1 className="text-2xl font-semibold tracking-normal md:text-3xl">{title}</h1>
              </div>
            </div>
            <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" onClick={() => seedDemoOrder("verified")}>
              Cargar demo
            </Button>
            <Badge variant={displayPersistenceMode === "prisma" ? "default" : displayPersistenceMode === "error" ? "destructive" : "outline"}>
              {persistenceLabel(displayPersistenceMode)}
            </Badge>
            <Button type="button" variant="ghost" onClick={resetDemo}>
              Reiniciar
            </Button>
          </div>
        </header>
        {lastPersistenceMessage ? (
          <div className="rounded-md border border-border bg-card px-4 py-3 text-xs text-muted-foreground">{lastPersistenceMessage}</div>
        ) : null}

        <section className="grid gap-3 md:grid-cols-4">
          {operationalStatuses.map((status) => (
            <Card key={status}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">{statusLabel[status]}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold">{tickets.filter((ticket) => ticket.status === status).length}</div>
              </CardContent>
            </Card>
          ))}
        </section>

        <section className="grid gap-4 xl:grid-cols-[1fr_320px]">
          <div className="grid gap-4 md:grid-cols-2">
            {activeTickets.length === 0 ? (
              <Card className="md:col-span-2">
                <CardContent className="p-8 text-center text-sm text-muted-foreground">
                  No hay tickets activos para esta estación. Carga demo o crea un pedido desde POS.
                </CardContent>
              </Card>
            ) : (
              activeTickets.map((ticket) => {
                const order = orderFor(ticket);
                return (
                  <Card key={ticket.id} className="overflow-hidden">
                    <CardHeader className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <CardTitle>Ticket #{ticket.id.slice(-6)}</CardTitle>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Orden #{ticket.orderId.slice(-8)} · {order ? formatMxCurrency(order.total) : "Mock"}
                          </p>
                        </div>
                        <Badge className={statusTone[ticket.status]}>{statusLabel[ticket.status]}</Badge>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="size-3.5" />
                        {new Date(ticket.createdAt).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-3">
                        {ticket.items.map((item) => (
                          <div key={item.productId} className="rounded-md border border-border p-3">
                            <div className="flex items-center justify-between">
                              <p className="font-medium">{item.name}</p>
                              <Badge variant="outline">x{item.quantity}</Badge>
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {item.station} · {item.routeTarget}
                            </p>
                          </div>
                        ))}
                      </div>
                      <Separator />
                      <div className="grid grid-cols-2 gap-2">
                        {operationalStatuses.slice(0, 3).map((status) => (
                          <Button
                            key={status}
                            type="button"
                            variant={ticket.status === status ? "default" : "secondary"}
                            onClick={() => updateStatus(ticket.id, status)}
                          >
                            {statusLabel[status]}
                          </Button>
                        ))}
                        <Button
                          type="button"
                          variant="default"
                          onClick={() => updateStatus(ticket.id, nextStatus[ticket.status])}
                          disabled={ticket.status === "DELIVERED"}
                        >
                          Avanzar
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Entregados</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {doneTickets.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aún no hay tickets entregados.</p>
              ) : (
                doneTickets.map((ticket) => (
                  <div key={ticket.id} className="flex items-center gap-3 rounded-md border border-border p-3 text-sm">
                    <PackageCheck className="size-4 text-primary" />
                    <div>
                      <p className="font-medium">#{ticket.id.slice(-6)}</p>
                      <p className="text-xs text-muted-foreground">{ticket.items.map((item) => item.name).join(", ")}</p>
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
