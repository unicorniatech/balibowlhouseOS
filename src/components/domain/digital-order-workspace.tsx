"use client";

import { useMemo, useState, useTransition } from "react";
import { CheckCircle2, Minus, Plus, Salad, ShoppingBag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { createQrOrder, type DigitalMenuSnapshot } from "@/server/actions/qr-ordering-service";

type DigitalProduct = DigitalMenuSnapshot["products"][number];
type CartItem = DigitalProduct & { quantity: number; notes?: string };

const builderOptions = {
  base: ["Arroz sushi", "Arroz integral", "Mix verde"],
  protein: ["Salmón", "Atún", "Tofu"],
  topping: ["Mango", "Pepino", "Edamame"],
  sauce: ["Ponzu", "Spicy mayo"],
};

function money(value: number) {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value);
}

export function DigitalOrderWorkspace({ snapshot, tableCode }: { snapshot: DigitalMenuSnapshot; tableCode: string }) {
  const [category, setCategory] = useState("Todo");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customer, setCustomer] = useState({ name: "", phone: "", notes: "" });
  const [builder, setBuilder] = useState({ base: "Arroz sushi", protein: "Salmón", topping: "Mango", sauce: "Ponzu" });
  const [message, setMessage] = useState<{ ok: boolean; text: string; orderId?: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const categories = ["Todo", ...Array.from(new Set(snapshot.products.map((product) => product.category)))];
  const visibleProducts = category === "Todo" ? snapshot.products : snapshot.products.filter((product) => product.category === category);
  const subtotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);

  function addProduct(product: DigitalProduct) {
    setCart((current) => {
      const existing = current.find((item) => item.id === product.id);
      if (existing) return current.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      return [...current, { ...product, quantity: 1 }];
    });
  }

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

  function decrement(productId: string) {
    setCart((current) => current.map((item) => item.id === productId ? { ...item, quantity: item.quantity - 1 } : item).filter((item) => item.quantity > 0));
  }

  const normalizedItems = useMemo(() => {
    return cart.map((item) => {
      const productId = item.id.startsWith("builder-") ? "bali-bowl-salmon" : item.id;
      return { productId, quantity: item.quantity, notes: item.id.startsWith("builder-") ? item.description : item.notes };
    });
  }, [cart]);

  function submitOrder() {
    setMessage(null);
    startTransition(async () => {
      const result = await createQrOrder({
        tableCode,
        customerName: customer.name,
        customerPhone: customer.phone,
        notes: customer.notes,
        items: normalizedItems,
      });
      setMessage({ ok: result.ok, text: result.message, orderId: result.orderId });
      if (result.ok) {
        setCart([]);
        setCustomer({ name: "", phone: "", notes: "" });
      }
    });
  }

  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground">
      <div className="mx-auto grid w-full max-w-md gap-4">
        <header className="sticky top-0 z-30 -mx-4 border-b border-border bg-background/95 px-4 py-3 backdrop-blur">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">BaliBowlHouse · Menú digital</p>
              <h1 className="text-2xl font-semibold">{snapshot.table?.name ?? `Mesa ${tableCode}`}</h1>
            </div>
            <Badge variant={snapshot.connected ? "default" : "destructive"}>{snapshot.connected ? "DB conectada" : "Offline local"}</Badge>
          </div>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {categories.map((item) => (
              <Button key={item} type="button" size="sm" variant={category === item ? "default" : "secondary"} onClick={() => setCategory(item)}>
                {item}
              </Button>
            ))}
          </div>
        </header>

        {message ? (
          <div className={`rounded-lg border p-4 ${message.ok ? "border-primary/40 bg-primary/10" : "border-destructive/40 bg-destructive/10"}`}>
            <div className="flex items-center gap-2">
              {message.ok ? <CheckCircle2 className="size-5 text-primary" /> : null}
              <p className="font-medium">{message.text}</p>
            </div>
            {message.orderId ? <p className="mt-2 font-mono text-xs text-muted-foreground">Orden #{message.orderId.slice(-8)}</p> : null}
          </div>
        ) : null}

        <section className="grid gap-3">
          {visibleProducts.map((product) => (
            <button key={product.id} type="button" className="rounded-lg border border-border bg-card p-4 text-left" onClick={() => addProduct(product)}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-semibold">{product.name}</p>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">{product.description}</p>
                </div>
                <Badge>{money(product.price)}</Badge>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge variant="outline">{product.station}</Badge>
                <Badge variant="outline">{product.loyaltyPoints} pts</Badge>
              </div>
            </button>
          ))}
        </section>

        <section className="rounded-lg border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><Salad className="size-5" /> Arma tu Bowl</h2>
            <Badge>$199</Badge>
          </div>
          <div className="grid gap-3">
            {Object.entries(builderOptions).map(([key, options]) => (
              <label key={key} className="grid gap-1 text-sm">
                <span className="capitalize text-muted-foreground">{key}</span>
                <select className="h-10 rounded-md border border-border bg-background px-3" value={builder[key as keyof typeof builder]} onChange={(event) => setBuilder((current) => ({ ...current, [key]: event.target.value }))}>
                  {options.map((option) => <option key={option}>{option}</option>)}
                </select>
              </label>
            ))}
            <Button type="button" onClick={addBuilderBowl}>Agregar bowl</Button>
          </div>
        </section>

        <section className="sticky bottom-0 -mx-4 border-t border-border bg-background/95 px-4 py-4 backdrop-blur">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><ShoppingBag className="size-5" /> Tu pedido</h2>
            <p className="font-mono text-xl font-semibold">{money(subtotal)}</p>
          </div>
          <div className="mb-3 grid max-h-48 gap-2 overflow-y-auto">
            {cart.length === 0 ? <p className="text-sm text-muted-foreground">Toca un producto para agregarlo.</p> : cart.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 rounded-md border border-border p-3">
                <div>
                  <p className="font-medium">{item.name}</p>
                  <p className="text-xs text-muted-foreground">{money(item.price)} · x{item.quantity}</p>
                </div>
                <div className="flex items-center gap-1">
                  <Button type="button" size="icon-sm" variant="secondary" onClick={() => decrement(item.id)}><Minus className="size-4" /></Button>
                  <Button type="button" size="icon-sm" variant="secondary" onClick={() => addProduct(item)}><Plus className="size-4" /></Button>
                </div>
              </div>
            ))}
          </div>
          <div className="grid gap-2">
            <input className="h-11 rounded-md border border-border bg-background px-3 text-sm" placeholder="Nombre opcional" value={customer.name} onChange={(event) => setCustomer((current) => ({ ...current, name: event.target.value }))} />
            <input className="h-11 rounded-md border border-border bg-background px-3 text-sm" placeholder="Teléfono para Club Bali opcional" value={customer.phone} onChange={(event) => setCustomer((current) => ({ ...current, phone: event.target.value }))} />
            <textarea className="min-h-20 rounded-md border border-border bg-background px-3 py-2 text-sm" placeholder="Notas del pedido" value={customer.notes} onChange={(event) => setCustomer((current) => ({ ...current, notes: event.target.value }))} />
            <Button type="button" size="lg" disabled={cart.length === 0 || isPending} onClick={submitOrder} data-testid="submit-qr-order">
              {isPending ? "Enviando..." : "Enviar pedido"}
            </Button>
          </div>
        </section>
      </div>
    </main>
  );
}
