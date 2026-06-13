"use client";

import { useMemo, useState, useTransition } from "react";
import { CheckCircle2, PackageCheck, Plus, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createPurchaseOrder, createSupplier, receivePurchaseOrder, type FinancialActionResult, type PurchaseOrderRow, type SupplierRow } from "@/server/actions/financial-ops";

type IngredientOption = {
  id: string;
  name: string;
  unit: string;
  averageCost: number;
};

const inputClass = "h-9 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary";
const labelClass = "grid gap-1 text-xs font-medium text-muted-foreground";

function key(prefix: string) {
  return `${prefix}_${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;
}

function ResultMessage({ result }: { result: FinancialActionResult | null }) {
  if (!result) return null;
  return <p className={`rounded-md border p-3 text-sm ${result.ok ? "border-primary/40 bg-primary/10 text-foreground" : "border-destructive/40 bg-destructive/10 text-destructive"}`}>{result.message}</p>;
}

export function SupplierCreateForm() {
  const [supplier, setSupplier] = useState({ name: "", contact: "", phone: "", email: "", category: "Pescados y mariscos", notes: "" });
  const [result, setResult] = useState<FinancialActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <label className={labelClass}>Nombre<input data-testid="supplier-name" className={inputClass} value={supplier.name} onChange={(event) => setSupplier({ ...supplier, name: event.target.value })} /></label>
        <label className={labelClass}>Contacto<input data-testid="supplier-contact" className={inputClass} value={supplier.contact} onChange={(event) => setSupplier({ ...supplier, contact: event.target.value })} /></label>
        <label className={labelClass}>Teléfono<input data-testid="supplier-phone" className={inputClass} value={supplier.phone} onChange={(event) => setSupplier({ ...supplier, phone: event.target.value })} /></label>
        <label className={labelClass}>Email<input data-testid="supplier-email" className={inputClass} value={supplier.email} onChange={(event) => setSupplier({ ...supplier, email: event.target.value })} /></label>
        <label className={labelClass}>Categoría<input data-testid="supplier-category" className={inputClass} value={supplier.category} onChange={(event) => setSupplier({ ...supplier, category: event.target.value })} /></label>
        <label className={labelClass}>Notas<input data-testid="supplier-notes" className={inputClass} value={supplier.notes} onChange={(event) => setSupplier({ ...supplier, notes: event.target.value })} /></label>
      </div>
      <Button
        data-testid="create-supplier"
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const response = await createSupplier({ ...supplier, isActive: true });
            setResult(response);
            if (response.ok) setSupplier({ name: "", contact: "", phone: "", email: "", category: "Pescados y mariscos", notes: "" });
          })
        }
      >
        <Truck className="size-4" />
        {pending ? "Guardando..." : "Crear proveedor"}
      </Button>
      <ResultMessage result={result} />
    </div>
  );
}

export function PurchaseOrderCreateForm({ suppliers, ingredients }: { suppliers: SupplierRow[]; ingredients: IngredientOption[] }) {
  const activeSuppliers = suppliers.filter((supplier) => supplier.isActive);
  const [draft, setDraft] = useState({
    supplierId: activeSuppliers[0]?.id ?? "",
    ingredientId: ingredients[0]?.id ?? "",
    quantity: "5",
    unitCost: String(ingredients[0]?.averageCost || 50),
    expectedAt: new Date().toISOString().slice(0, 10),
    notes: "OC mock Phase 4A",
  });
  const [result, setResult] = useState<FinancialActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const selectedIngredient = ingredients.find((ingredient) => ingredient.id === draft.ingredientId);
  const estimated = Number(draft.quantity || 0) * Number(draft.unitCost || 0);

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <label className={labelClass}>
          Proveedor
          <select data-testid="po-supplier" className={inputClass} value={draft.supplierId} onChange={(event) => setDraft({ ...draft, supplierId: event.target.value })}>
            {activeSuppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
          </select>
        </label>
        <label className={labelClass}>Fecha esperada<input data-testid="po-date" className={inputClass} type="date" value={draft.expectedAt} onChange={(event) => setDraft({ ...draft, expectedAt: event.target.value })} /></label>
        <label className={labelClass}>
          Ingrediente
          <select data-testid="po-ingredient" className={inputClass} value={draft.ingredientId} onChange={(event) => {
            const next = ingredients.find((ingredient) => ingredient.id === event.target.value);
            setDraft({ ...draft, ingredientId: event.target.value, unitCost: String(next?.averageCost || 50) });
          }}>
            {ingredients.map((ingredient) => <option key={ingredient.id} value={ingredient.id}>{ingredient.name} · {ingredient.unit}</option>)}
          </select>
        </label>
        <label className={labelClass}>Cantidad<input data-testid="po-quantity" className={inputClass} inputMode="decimal" value={draft.quantity} onChange={(event) => setDraft({ ...draft, quantity: event.target.value })} /></label>
        <label className={labelClass}>Costo unitario<input data-testid="po-unit-cost" className={inputClass} inputMode="decimal" value={draft.unitCost} onChange={(event) => setDraft({ ...draft, unitCost: event.target.value })} /></label>
        <label className={labelClass}>Observaciones<input data-testid="po-notes" className={inputClass} value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} /></label>
      </div>
      <div className="rounded-md border border-border p-3 text-sm text-muted-foreground">
        Item: {selectedIngredient?.name ?? "Ingrediente"} · Costo estimado ${estimated.toFixed(2)}
      </div>
      <Button
        data-testid="create-purchase-order"
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const response = await createPurchaseOrder({
              supplierId: draft.supplierId,
              expectedAt: draft.expectedAt,
              notes: draft.notes,
              items: [{ ingredientId: draft.ingredientId, quantity: Number(draft.quantity), unitCost: Number(draft.unitCost) }],
            });
            setResult(response);
          })
        }
      >
        <Plus className="size-4" />
        {pending ? "Creando..." : "Crear orden"}
      </Button>
      <ResultMessage result={result} />
    </div>
  );
}

export function PurchaseReceivingPanel({ orders }: { orders: PurchaseOrderRow[] }) {
  const receivableOrders = orders.filter((order) => !["RECEIVED", "CANCELLED"].includes(order.status));
  const [orderId, setOrderId] = useState(receivableOrders[0]?.id ?? "");
  const order = useMemo(() => receivableOrders.find((item) => item.id === orderId) ?? receivableOrders[0], [orderId, receivableOrders]);
  const firstItem = order?.items[0];
  const [quantity, setQuantity] = useState("1");
  const [result, setResult] = useState<FinancialActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  function receive(mode: "PARTIAL" | "FULL") {
    if (!order || !firstItem) return;
    const qty = mode === "FULL" ? firstItem.missingQty : Number(quantity);
    startTransition(async () => {
      setResult(
        await receivePurchaseOrder({
          purchaseOrderId: order.id,
          mode,
          idempotencyKey: key(mode.toLowerCase()),
          notes: mode === "FULL" ? "Recepción completa UI" : "Recepción parcial UI",
          items: [{ purchaseOrderItemId: firstItem.id, quantityReceived: qty, unitCost: firstItem.unitCost, quantityMissing: Math.max(0, firstItem.missingQty - qty) }],
        }),
      );
    });
  }

  if (!order || !firstItem) return <p className="text-sm text-muted-foreground">No hay órdenes abiertas para recibir.</p>;

  return (
    <div className="space-y-3">
      <label className={labelClass}>
        Orden abierta
        <select data-testid="receipt-order" className={inputClass} value={order.id} onChange={(event) => setOrderId(event.target.value)}>
          {receivableOrders.map((item) => <option key={item.id} value={item.id}>{item.supplierName} · #{item.id.slice(-6)} · {item.status}</option>)}
        </select>
      </label>
      <div className="rounded-md border border-border p-3 text-sm">
        <p className="font-medium">{firstItem.ingredientName}</p>
        <p className="text-muted-foreground">Pedido {firstItem.quantity} {firstItem.unit} · recibido {firstItem.receivedQty} · faltante {firstItem.missingQty}</p>
      </div>
      <label className={labelClass}>Cantidad parcial<input data-testid="receipt-quantity" className={inputClass} inputMode="decimal" value={quantity} onChange={(event) => setQuantity(event.target.value)} /></label>
      <div className="grid gap-2 sm:grid-cols-2">
        <Button data-testid="receive-partial" type="button" variant="secondary" disabled={pending} onClick={() => receive("PARTIAL")}>
          <PackageCheck className="size-4" />
          Recibir parcial
        </Button>
        <Button data-testid="receive-full" type="button" disabled={pending} onClick={() => receive("FULL")}>
          <CheckCircle2 className="size-4" />
          Recibir completo
        </Button>
      </div>
      <ResultMessage result={result} />
    </div>
  );
}
