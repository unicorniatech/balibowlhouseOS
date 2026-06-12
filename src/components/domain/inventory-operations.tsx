"use client";

import { useMemo, useState, useTransition } from "react";
import { AlertTriangle, Factory, PackagePlus, Scale, Search, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  registerManualAdjustment,
  registerPurchaseReceipt,
  registerSimpleProduction,
  registerWaste,
  type InventoryActionResult,
  type InventoryIngredientRow,
  type InventoryMovementRow,
} from "@/server/actions/inventory-service";

type MovementFilter = {
  ingredientId: string;
  type: string;
  date: string;
};

type InventoryOperationsProps = {
  ingredients: InventoryIngredientRow[];
  movements: InventoryMovementRow[];
};

const inputClass =
  "h-9 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";
const labelClass = "grid gap-1.5 text-xs font-medium text-muted-foreground";
const movementTypes = [
  ["", "Todos"],
  ["PURCHASE_RECEIPT", "Compra"],
  ["SALE_CONSUMPTION", "Consumo por venta"],
  ["MANUAL_ADJUSTMENT", "Ajuste manual"],
  ["WASTE", "Merma"],
  ["PRODUCTION_CONSUMPTION", "Producción input"],
  ["PRODUCTION_OUTPUT", "Producción output"],
] as const;

function createKey(prefix: string) {
  return `${prefix}_${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;
}

function formatQty(value: number, unit?: string) {
  return `${new Intl.NumberFormat("es-MX", { maximumFractionDigits: 3 }).format(value)}${unit ? ` ${unit}` : ""}`;
}

function formatCurrency(value: number | null) {
  if (value === null) return "-";
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value);
}

function movementLabel(type: string) {
  return movementTypes.find(([value]) => value === type)?.[1] ?? type;
}

export function InventoryOperations({ ingredients, movements }: InventoryOperationsProps) {
  const [activeAction, setActiveAction] = useState<"purchase" | "adjustment" | "waste" | "production">("purchase");
  const [confirming, setConfirming] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => Promise<InventoryActionResult>) | null>(null);
  const [summary, setSummary] = useState("");
  const [result, setResult] = useState<InventoryActionResult | null>(null);
  const [isPending, startTransition] = useTransition();
  const [purchase, setPurchase] = useState({ ingredientId: ingredients[0]?.id ?? "", quantity: "1", unitCost: "50", supplierName: "Proveedor mock" });
  const [adjustment, setAdjustment] = useState({ ingredientId: ingredients[0]?.id ?? "", quantity: "0.1", reason: "Conteo físico" });
  const [waste, setWaste] = useState({ ingredientId: ingredients[0]?.id ?? "", quantity: "0.1", reason: "Merma operación" });
  const [production, setProduction] = useState({ preparation: "PONZU" as const, quantityProduced: "1" });
  const [filters, setFilters] = useState<MovementFilter>({ ingredientId: "", type: "", date: "" });

  const ingredientById = useMemo(() => new Map(ingredients.map((ingredient) => [ingredient.id, ingredient])), [ingredients]);
  const filteredMovements = movements.filter((movement) => {
    const sameIngredient = !filters.ingredientId || movement.ingredientId === filters.ingredientId;
    const sameType = !filters.type || movement.type === filters.type;
    const sameDate = !filters.date || movement.createdAt.slice(0, 10) === filters.date;
    return sameIngredient && sameType && sameDate;
  });

  function askConfirmation(nextSummary: string, action: () => Promise<InventoryActionResult>) {
    setResult(null);
    setSummary(nextSummary);
    setPendingAction(() => action);
    setConfirming(true);
  }

  function runConfirmedAction() {
    if (!pendingAction) return;
    startTransition(async () => {
      const response = await pendingAction();
      setResult(response);
      setConfirming(false);
      setPendingAction(null);
    });
  }

  function ingredientOptions() {
    return ingredients.map((ingredient) => (
      <option key={ingredient.id} value={ingredient.id}>
        {ingredient.name} · {formatQty(ingredient.stock, ingredient.unit)}
      </option>
    ));
  }

  function selectedLabel(ingredientId: string) {
    const ingredient = ingredientById.get(ingredientId);
    return ingredient ? `${ingredient.name} (${formatQty(ingredient.stock, ingredient.unit)})` : "Ingrediente";
  }

  return (
    <section className="grid gap-4 xl:grid-cols-[420px_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>Acciones operativas</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <Button data-testid="inventory-action-purchase" type="button" variant={activeAction === "purchase" ? "default" : "secondary"} onClick={() => setActiveAction("purchase")}>
              <PackagePlus className="size-4" />
              Compra
            </Button>
            <Button data-testid="inventory-action-adjustment" type="button" variant={activeAction === "adjustment" ? "default" : "secondary"} onClick={() => setActiveAction("adjustment")}>
              <Scale className="size-4" />
              Ajuste
            </Button>
            <Button data-testid="inventory-action-waste" type="button" variant={activeAction === "waste" ? "default" : "secondary"} onClick={() => setActiveAction("waste")}>
              <Trash2 className="size-4" />
              Merma
            </Button>
            <Button data-testid="inventory-action-production" type="button" variant={activeAction === "production" ? "default" : "secondary"} onClick={() => setActiveAction("production")}>
              <Factory className="size-4" />
              Producción
            </Button>
          </div>

          {activeAction === "purchase" ? (
            <div className="space-y-3">
              <label className={labelClass}>
                Ingrediente
                <select data-testid="purchase-ingredient" className={inputClass} value={purchase.ingredientId} onChange={(event) => setPurchase({ ...purchase, ingredientId: event.target.value })}>
                  {ingredientOptions()}
                </select>
              </label>
              <label className={labelClass}>
                Cantidad
                <input data-testid="purchase-quantity" className={inputClass} inputMode="decimal" value={purchase.quantity} onChange={(event) => setPurchase({ ...purchase, quantity: event.target.value })} />
              </label>
              <label className={labelClass}>
                Costo unitario
                <input data-testid="purchase-unit-cost" className={inputClass} inputMode="decimal" value={purchase.unitCost} onChange={(event) => setPurchase({ ...purchase, unitCost: event.target.value })} />
              </label>
              <label className={labelClass}>
                Proveedor mock
                <input data-testid="purchase-supplier" className={inputClass} value={purchase.supplierName} onChange={(event) => setPurchase({ ...purchase, supplierName: event.target.value })} />
              </label>
              <Button
                type="button"
                data-testid="purchase-review"
                className="w-full"
                onClick={() =>
                  askConfirmation(
                    `Recibir ${formatQty(Number(purchase.quantity))} de ${selectedLabel(purchase.ingredientId)} a ${formatCurrency(Number(purchase.unitCost))}.`,
                    () =>
                      registerPurchaseReceipt({
                        ingredientId: purchase.ingredientId,
                        quantity: Number(purchase.quantity),
                        unitCost: Number(purchase.unitCost),
                        supplierName: purchase.supplierName,
                        idempotencyKey: createKey("purchase"),
                      }),
                  )
                }
              >
                Revisar recepción
              </Button>
            </div>
          ) : null}

          {activeAction === "adjustment" ? (
            <div className="space-y-3">
              <label className={labelClass}>
                Ingrediente
                <select data-testid="adjustment-ingredient" className={inputClass} value={adjustment.ingredientId} onChange={(event) => setAdjustment({ ...adjustment, ingredientId: event.target.value })}>
                  {ingredientOptions()}
                </select>
              </label>
              <label className={labelClass}>
                Cantidad positiva o negativa
                <input data-testid="adjustment-quantity" className={inputClass} inputMode="decimal" value={adjustment.quantity} onChange={(event) => setAdjustment({ ...adjustment, quantity: event.target.value })} />
              </label>
              <label className={labelClass}>
                Motivo
                <input data-testid="adjustment-reason" className={inputClass} value={adjustment.reason} onChange={(event) => setAdjustment({ ...adjustment, reason: event.target.value })} />
              </label>
              <Button
                type="button"
                data-testid="adjustment-review"
                className="w-full"
                onClick={() =>
                  askConfirmation(`Aplicar ajuste ${formatQty(Number(adjustment.quantity))} a ${selectedLabel(adjustment.ingredientId)}.`, () =>
                    registerManualAdjustment({
                      ingredientId: adjustment.ingredientId,
                      quantity: Number(adjustment.quantity),
                      reason: adjustment.reason,
                      idempotencyKey: createKey("adjustment"),
                    }),
                  )
                }
              >
                Revisar ajuste
              </Button>
            </div>
          ) : null}

          {activeAction === "waste" ? (
            <div className="space-y-3">
              <label className={labelClass}>
                Ingrediente
                <select data-testid="waste-ingredient" className={inputClass} value={waste.ingredientId} onChange={(event) => setWaste({ ...waste, ingredientId: event.target.value })}>
                  {ingredientOptions()}
                </select>
              </label>
              <label className={labelClass}>
                Cantidad a descontar
                <input data-testid="waste-quantity" className={inputClass} inputMode="decimal" value={waste.quantity} onChange={(event) => setWaste({ ...waste, quantity: event.target.value })} />
              </label>
              <label className={labelClass}>
                Motivo
                <input data-testid="waste-reason" className={inputClass} value={waste.reason} onChange={(event) => setWaste({ ...waste, reason: event.target.value })} />
              </label>
              <Button
                type="button"
                data-testid="waste-review"
                className="w-full"
                onClick={() =>
                  askConfirmation(`Registrar merma de ${formatQty(Number(waste.quantity))} para ${selectedLabel(waste.ingredientId)}.`, () =>
                    registerWaste({ ingredientId: waste.ingredientId, quantity: Number(waste.quantity), reason: waste.reason, idempotencyKey: createKey("waste") }),
                  )
                }
              >
                Revisar merma
              </Button>
            </div>
          ) : null}

          {activeAction === "production" ? (
            <div className="space-y-3">
              <label className={labelClass}>
                Preparación mock
                <select data-testid="production-preparation" className={inputClass} value={production.preparation} onChange={(event) => setProduction({ ...production, preparation: event.target.value as "PONZU" })}>
                  <option value="PONZU">Ponzu preparado</option>
                </select>
              </label>
              <label className={labelClass}>
                Cantidad producida
                <input data-testid="production-quantity" className={inputClass} inputMode="decimal" value={production.quantityProduced} onChange={(event) => setProduction({ ...production, quantityProduced: event.target.value })} />
              </label>
              <p className="rounded-md border border-border bg-secondary/30 p-3 text-xs text-muted-foreground">
                Descuenta limón como input y aumenta ponzu como output.
              </p>
              <Button
                type="button"
                data-testid="production-review"
                className="w-full"
                onClick={() =>
                  askConfirmation(`Producir ${formatQty(Number(production.quantityProduced), "l")} de ponzu preparado.`, () =>
                    registerSimpleProduction({
                      preparation: production.preparation,
                      quantityProduced: Number(production.quantityProduced),
                      idempotencyKey: createKey("production"),
                    }),
                  )
                }
              >
                Revisar producción
              </Button>
            </div>
          ) : null}

          {confirming ? (
            <div className="space-y-3 rounded-md border border-primary/40 bg-primary/10 p-3">
              <div className="flex items-center gap-2 text-sm font-medium">
                <AlertTriangle className="size-4 text-primary" />
                Confirmar cambio
              </div>
              <p className="text-sm text-muted-foreground">{summary}</p>
              <div className="grid grid-cols-2 gap-2">
                <Button type="button" variant="secondary" onClick={() => setConfirming(false)} disabled={isPending}>
                  Cancelar
                </Button>
                <Button data-testid="inventory-confirm-apply" type="button" onClick={runConfirmedAction} disabled={isPending}>
                  {isPending ? "Guardando..." : "Aplicar"}
                </Button>
              </div>
            </div>
          ) : null}

          {result ? (
            <div className={`rounded-md border p-3 text-sm ${result.ok ? "border-primary/40 bg-primary/10" : "border-destructive/40 bg-destructive/10 text-destructive"}`}>
              {result.message}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <CardTitle>Historial filtrable</CardTitle>
            <Badge variant="outline">{filteredMovements.length} movimientos</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2 md:grid-cols-3">
            <label className={labelClass}>
              Ingrediente
              <select data-testid="filter-ingredient" className={inputClass} value={filters.ingredientId} onChange={(event) => setFilters({ ...filters, ingredientId: event.target.value })}>
                <option value="">Todos</option>
                {ingredients.map((ingredient) => (
                  <option key={ingredient.id} value={ingredient.id}>
                    {ingredient.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelClass}>
              Tipo
              <select data-testid="filter-type" className={inputClass} value={filters.type} onChange={(event) => setFilters({ ...filters, type: event.target.value })}>
                {movementTypes.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelClass}>
              Fecha
              <input data-testid="filter-date" className={inputClass} type="date" value={filters.date} onChange={(event) => setFilters({ ...filters, date: event.target.value })} />
            </label>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="py-2 pr-3">Tipo</th>
                  <th className="py-2 pr-3">Ingrediente</th>
                  <th className="py-2 pr-3">Cantidad</th>
                  <th className="py-2 pr-3">Costo</th>
                  <th className="py-2 pr-3">Referencia</th>
                  <th className="py-2 pr-3">Usuario</th>
                  <th className="py-2 pr-3">Fecha</th>
                </tr>
              </thead>
              <tbody>
                {filteredMovements.map((movement) => (
                  <tr key={movement.id} className="border-b border-border/70">
                    <td className="py-3 pr-3">{movementLabel(movement.type)}</td>
                    <td className="py-3 pr-3 font-medium capitalize">{movement.ingredientName}</td>
                    <td className="py-3 pr-3 font-mono">{formatQty(movement.quantity, movement.unit)}</td>
                    <td className="py-3 pr-3 font-mono">{formatCurrency(movement.unitCost)}</td>
                    <td className="py-3 pr-3 text-xs text-muted-foreground">{movement.reference ?? "-"}</td>
                    <td className="py-3 pr-3">{movement.userName}</td>
                    <td className="py-3 pr-3 text-xs text-muted-foreground">{new Date(movement.createdAt).toLocaleString("es-MX")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Search className="size-3.5" />
            Filtra por ingrediente, tipo o fecha sin salir de operación.
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
