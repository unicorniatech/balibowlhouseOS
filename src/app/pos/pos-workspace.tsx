"use client";

import { useEffect, useRef } from "react";
import { useState } from "react";
import { Banknote, CheckCircle2, Minus, Plus, Printer, QrCode, ReceiptText, RotateCcw, WalletCards } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { QrIncomingOrders } from "@/components/domain/qr-incoming-orders";
import { type PosProduct } from "@/domains/pos/pos-data";
import {
  loadOperationalSnapshot,
  persistCashShift,
  persistOperationalOrder,
  persistPaymentVerification,
  type PersistedOperationalSnapshot,
} from "@/server/actions/operational-persistence";
import { formatMxCurrency, usePosStore, type PosPayment } from "@/store/pos-store";

const categories: Array<PosProduct["category"] | "Todo"> = ["Todo", "Bowls", "Bebidas", "Extras"];

const builderOptions = {
  base: ["Arroz sushi", "Mix verde", "Arroz integral"],
  protein: ["Salmón", "Atún", "Tofu"],
  topping: ["Mango", "Edamame", "Pepino"],
  sauce: ["Ponzu", "Spicy mayo", "Ajonjolí"],
} as const;

function MiniQr({ label, url }: { label: string; url: string }) {
  return (
    <div className="grid gap-2 text-center">
      <div className="grid aspect-square w-full place-items-center rounded-md border border-border bg-background p-3">
        <div className="grid size-full place-items-center rounded-sm border border-primary/60 bg-[repeating-linear-gradient(45deg,var(--muted),var(--muted)_4px,transparent_4px,transparent_8px)] text-xs font-semibold text-primary">
          QR
        </div>
      </div>
      <div>
        <p className="text-xs font-medium">{label}</p>
        <p className="break-all text-[10px] leading-4 text-muted-foreground">{url}</p>
      </div>
    </div>
  );
}

function persistenceLabel(mode: "local" | "prisma" | "error") {
  if (mode === "prisma") return "DB conectada";
  if (mode === "error") return "Error DB";
  return "Offline local";
}

type PosWorkspaceProps = {
  demoMode?: "spei" | "verified";
  initialSnapshot?: PersistedOperationalSnapshot | null;
};

export function PosWorkspace({ demoMode, initialSnapshot }: PosWorkspaceProps) {
  const [customerDraft, setCustomerDraft] = useState({ name: "", phone: "" });
  const [builder, setBuilder] = useState({
    base: builderOptions.base[0],
    protein: builderOptions.protein[0],
    topping: builderOptions.topping[0],
    sauce: builderOptions.sauce[0],
  });
  const {
    catalog,
    selectedCategory,
    tables,
    selectedTableId,
    cart,
    cashShift,
    orders,
    printJobs,
    selectedOrderId,
    setCategory,
    selectTable,
    addProduct,
    decrementProduct,
    removeProduct,
    clearCart,
    openCashShift,
    closeCashShift,
    checkout,
    verifySpeiPayment,
    markPrintJobPrinted,
    resetDemo,
    seedDemoOrder,
    hydratePersistedSnapshot,
    persistenceMode,
    lastPersistenceMessage,
    setPersistenceResult,
  } = usePosStore();
  const seededDemoRef = useRef(false);
  const visibleCatalog = selectedCategory === "Todo" ? catalog : catalog.filter((product) => product.category === selectedCategory);
  const subtotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);
  const points = cart.reduce((total, item) => total + item.loyaltyPoints * item.quantity, 0);
  const openShift = cashShift?.status === "OPEN";
  const pendingSpeiOrders = orders.filter((order) => order.payment.method === "SPEI_TRANSFER" && order.payment.status === "MANUAL_REVIEW");
  const queuedPrintJobs = printJobs.filter((job) => job.status === "QUEUED");
  const selectedOrder = orders.find((order) => order.id === selectedOrderId) ?? orders[0];
  const currentTicket = selectedOrder
    ? {
        order: selectedOrder,
        printJob: printJobs.find((job) => job.orderId === selectedOrder.id),
        table: tables.find((table) => table.id === selectedOrder.tableId),
      }
    : null;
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
    seedDemoOrder(demoMode);
  }, [demoMode, seedDemoOrder]);

  function addBuilderBowl() {
    addProduct({
      id: `builder-${builder.base}-${builder.protein}-${builder.topping}-${builder.sauce}`.toLowerCase().replace(/\s+/g, "-"),
      category: "Bowls",
      name: "Arma tu Bowl",
      description: `${builder.base}, ${builder.protein}, ${builder.topping}, ${builder.sauce}.`,
      price: 199,
      station: "Cocina",
      routeTarget: "KITCHEN",
      ingredients: [builder.base, builder.protein, builder.topping, builder.sauce],
      loyaltyPoints: 20,
    });
  }

  async function openShiftAndPersist(openingAmount: number) {
    openCashShift(openingAmount);
    const shift = usePosStore.getState().cashShift;
    const result = await persistCashShift(shift);
    setPersistenceResult(result.mode === "prisma" ? "prisma" : "error", result.message);
  }

  async function checkoutAndPersist(method: PosPayment["method"]) {
    checkout(method, customerDraft);
    const state = usePosStore.getState();
    const order = state.orders.find((item) => item.id === state.selectedOrderId) ?? state.orders[0];
    if (!order) return;
    const result = await persistOperationalOrder({
      order,
      stationTickets: state.stationTickets.filter((ticket) => ticket.orderId === order.id),
      printJob: state.printJobs.find((job) => job.orderId === order.id),
      cashShift: state.cashShift,
    });
    setPersistenceResult(result.mode === "prisma" ? "prisma" : "error", result.message);
    if (result.ok) setCustomerDraft({ name: "", phone: "" });
  }

  async function verifySpeiAndPersist(orderId: string) {
    verifySpeiPayment(orderId);
    const order = usePosStore.getState().orders.find((item) => item.id === orderId);
    if (!order) return;
    const result = await persistPaymentVerification(orderId, order.payment);
    setPersistenceResult(result.mode === "prisma" ? "prisma" : "error", result.message);
  }

  async function refreshPersistedData() {
    const snapshot = await loadOperationalSnapshot();
    if (!snapshot) {
      setPersistenceResult("error", "Error DB; se conserva operación local.");
      return;
    }
    hydratePersistedSnapshot(snapshot);
    setPersistenceResult("prisma", "DB conectada; snapshot Prisma cargado.");
  }

  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6" data-testid="pos-workspace">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">BaliBowlHouse OS · Phase 1A</p>
            <h1 className="text-2xl font-semibold tracking-normal md:text-3xl">POS funcional</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={openShift ? "secondary" : "outline"}>{openShift ? "Caja abierta" : "Caja cerrada"}</Badge>
            <Badge variant={displayPersistenceMode === "prisma" ? "default" : displayPersistenceMode === "error" ? "destructive" : "outline"}>
              {persistenceLabel(displayPersistenceMode)}
            </Badge>
            <Badge variant="outline">{orders.length} pedidos locales</Badge>
            <Badge variant="outline">{queuedPrintJobs.length} prints en cola</Badge>
            <Button type="button" variant="secondary" onClick={refreshPersistedData}>
              Cargar DB
            </Button>
            <Button type="button" variant="ghost" data-testid="reset-pos" onClick={resetDemo}>
              Reiniciar demo
            </Button>
          </div>
        </header>
        {lastPersistenceMessage ? (
          <div className="rounded-md border border-border bg-card px-4 py-3 text-xs text-muted-foreground">{lastPersistenceMessage}</div>
        ) : null}

        <QrIncomingOrders orders={orders} />

        <section className="grid gap-4 lg:grid-cols-[1.25fr_0.85fr_0.9fr]">
          <div className="space-y-4">
            <Card>
              <CardHeader className="gap-3">
                <div className="flex items-center justify-between gap-3">
                  <CardTitle>Catálogo</CardTitle>
                  <Badge variant="secondary">Mock es-MX</Badge>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {categories.map((category) => (
                    <Button
                      key={category}
                      type="button"
                      variant={selectedCategory === category ? "default" : "secondary"}
                      onClick={() => setCategory(category)}
                    >
                      {category}
                    </Button>
                  ))}
                </div>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                {visibleCatalog.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    data-testid={`product-${product.id}`}
                    className="rounded-lg border border-border bg-card p-4 text-left transition hover:border-primary/70 hover:bg-secondary/50"
                    onClick={() => addProduct(product)}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">{product.name}</p>
                        <p className="mt-1 text-xs leading-5 text-muted-foreground">{product.description}</p>
                      </div>
                      <Badge>{formatMxCurrency(product.price)}</Badge>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Badge variant="outline">{product.station}</Badge>
                      <Badge variant="outline">{product.loyaltyPoints} pts</Badge>
                    </div>
                  </button>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-3">
                  <CardTitle>Bowl Builder MVP</CardTitle>
                  <Badge variant="outline">Sin inventario real</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  {Object.entries(builderOptions).map(([key, options]) => (
                    <div key={key} className="space-y-2">
                      <p className="text-xs font-medium uppercase text-muted-foreground">{key}</p>
                      <div className="flex flex-wrap gap-2">
                        {options.map((option) => (
                          <Button
                            key={option}
                            type="button"
                            variant={builder[key as keyof typeof builder] === option ? "default" : "secondary"}
                            onClick={() => setBuilder((current) => ({ ...current, [key]: option }))}
                          >
                            {option}
                          </Button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="rounded-md border border-border p-3 text-sm text-muted-foreground">
                  {builder.base} · {builder.protein} · {builder.topping} · {builder.sauce}
                </div>
                <Button type="button" className="w-full" onClick={addBuilderBowl}>
                  <Plus className="size-4" />
                  Agregar bowl configurable
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Mesa / canal</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {tables.map((table) => (
                  <Button
                    key={table.id}
                    type="button"
                    variant={selectedTableId === table.id ? "default" : "secondary"}
                    onClick={() => selectTable(table.id)}
                    className="h-auto flex-col py-3"
                  >
                    <span>{table.label}</span>
                    <span className="text-xs opacity-70">{table.area}</span>
                  </Button>
                ))}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Carrito</CardTitle>
              <Button type="button" variant="ghost" onClick={clearCart} disabled={cart.length === 0}>
                <RotateCcw className="size-4" />
                Limpiar
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {cart.length === 0 ? (
                <div className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                  Agrega productos del catálogo para crear un pedido.
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.productId} className="space-y-3 rounded-md border border-border p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">{item.name}</p>
                        <p className="text-xs text-muted-foreground">{item.station}</p>
                      </div>
                      <p className="font-mono text-sm">{formatMxCurrency(item.price * item.quantity)}</p>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Button type="button" variant="secondary" size="icon" onClick={() => decrementProduct(item.productId)}>
                          <Minus className="size-4" />
                        </Button>
                        <span className="w-8 text-center font-mono">{item.quantity}</span>
                        <Button
                          type="button"
                          variant="secondary"
                          size="icon"
                          onClick={() => {
                            const product = catalog.find((candidate) => candidate.id === item.productId);
                            if (product) addProduct(product);
                          }}
                        >
                          <Plus className="size-4" />
                        </Button>
                      </div>
                      <Button type="button" variant="ghost" onClick={() => removeProduct(item.productId)}>
                        Quitar
                      </Button>
                    </div>
                  </div>
                ))
              )}

              <Separator />
              <div className="space-y-3 rounded-md border border-border p-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">Cliente Club Bali</p>
                    <p className="text-xs text-muted-foreground">Opcional: teléfono para CRM, puntos y reseña.</p>
                  </div>
                  <Badge variant="outline">$10 = 1 pt</Badge>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                    Nombre
                    <input
                      data-testid="pos-customer-name"
                      className="h-9 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary"
                      value={customerDraft.name}
                      onChange={(event) => setCustomerDraft((current) => ({ ...current, name: event.target.value }))}
                      placeholder="Mariana Club"
                    />
                  </label>
                  <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                    Teléfono
                    <input
                      data-testid="pos-customer-phone"
                      className="h-9 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary"
                      value={customerDraft.phone}
                      onChange={(event) => setCustomerDraft((current) => ({ ...current, phone: event.target.value }))}
                      placeholder="+52 55 1234 5678"
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-mono">{formatMxCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Puntos loyalty</span>
                  <span className="font-mono">{points} pts</span>
                </div>
                <div className="flex justify-between text-base font-semibold">
                  <span>Total</span>
                  <span>{formatMxCurrency(subtotal)}</span>
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <Button type="button" data-testid="checkout-cash" onClick={() => checkoutAndPersist("CASH")} disabled={!openShift || cart.length === 0}>
                  <Banknote className="size-4" />
                  Efectivo
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  data-testid="checkout-spei"
                  onClick={() => checkoutAndPersist("SPEI_TRANSFER")}
                  disabled={!openShift || cart.length === 0}
                >
                  <WalletCards className="size-4" />
                  SPEI manual
                </Button>
              </div>
              {!openShift ? <p className="text-xs text-muted-foreground">Abre caja para cobrar pedidos.</p> : null}
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>CashShift</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {openShift && cashShift ? (
                  <>
                    <div className="rounded-md border border-border p-3">
                      <p className="text-xs text-muted-foreground">Fondo inicial</p>
                      <p className="font-mono text-xl">{formatMxCurrency(cashShift.openingAmount)}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{new Date(cashShift.openedAt).toLocaleString("es-MX")}</p>
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={async () => {
                        closeCashShift();
                        const result = await persistCashShift(usePosStore.getState().cashShift);
                        setPersistenceResult(result.mode === "prisma" ? "prisma" : "error", result.message);
                      }}
                      className="w-full"
                    >
                      Cerrar caja
                    </Button>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-muted-foreground">Apertura rápida de caja para operación mock.</p>
                    <div className="grid grid-cols-3 gap-2">
                      {[1000, 1500, 2000].map((amount) => (
                        <Button
                          key={amount}
                          type="button"
                          variant="secondary"
                          data-testid={`open-shift-${amount}`}
                          onClick={() => openShiftAndPersist(amount)}
                        >
                          {formatMxCurrency(amount)}
                        </Button>
                      ))}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Verificación SPEI</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {pendingSpeiOrders.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No hay transferencias pendientes.</p>
                ) : (
                  pendingSpeiOrders.map((order) => (
                    <div key={order.id} className="rounded-md border border-border p-3">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-medium">{order.payment.reference}</p>
                          <p className="text-xs text-muted-foreground">{formatMxCurrency(order.total)}</p>
                        </div>
                        <Button type="button" variant="secondary" data-testid="verify-spei" onClick={() => verifySpeiAndPersist(order.id)}>
                          <CheckCircle2 className="size-4" />
                          Confirmar
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Ticket cliente</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4" data-testid="customer-ticket">
                {!currentTicket ? (
                  <p className="text-sm text-muted-foreground">Cobra un pedido para generar ticket y PrintJob.</p>
                ) : (
                  <>
                    <div className="rounded-md border border-border p-3">
                      <div className="flex items-center justify-between">
                        <p className="font-medium">#{currentTicket.order.id.slice(-8)}</p>
                        <Badge>{currentTicket.order.payment.status}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {currentTicket.table?.label} · {formatMxCurrency(currentTicket.order.total)} ·{" "}
                        {currentTicket.order.loyaltyPoints} pts ganados
                      </p>
                      {currentTicket.order.customerName || currentTicket.order.customerPhone ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Cliente: {currentTicket.order.customerName ?? "Club Bali"} {currentTicket.order.customerPhone ? `· ${currentTicket.order.customerPhone}` : ""}
                        </p>
                      ) : null}
                    </div>
                    {currentTicket.printJob ? (
                      <>
                        <div className="grid gap-2 rounded-md border border-border bg-secondary/30 p-3 text-xs text-muted-foreground">
                          <p>Escanea para ver tus puntos en Club Bali.</p>
                          <p>Ayúdanos con una reseña y gana puntos.</p>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <MiniQr label="QR Loyalty / Club Bali" url={currentTicket.printJob.loyaltyQrUrl} />
                          <MiniQr label="QR Reseña" url={currentTicket.printJob.reviewQrUrl} />
                        </div>
                        <Button
                          type="button"
                          variant={currentTicket.printJob.status === "PRINTED" ? "secondary" : "default"}
                          onClick={() => markPrintJobPrinted(currentTicket.printJob?.id ?? "")}
                          className="w-full"
                        >
                          <Printer className="size-4" />
                          {currentTicket.printJob.status === "PRINTED" ? "Ticket impreso" : "Marcar PrintJob impreso"}
                        </Button>
                      </>
                    ) : null}
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Offline local</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-md border border-border p-3">
                  <ReceiptText className="mx-auto mb-2 size-4 text-primary" />
                  {orders.length} órdenes
                </div>
                <div className="rounded-md border border-border p-3">
                  <Printer className="mx-auto mb-2 size-4 text-primary" />
                  {printJobs.length} jobs
                </div>
                <div className="rounded-md border border-border p-3">
                  <QrCode className="mx-auto mb-2 size-4 text-primary" />
                  2 QR
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      </div>
    </main>
  );
}
