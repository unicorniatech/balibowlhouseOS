import Link from "next/link";
import { CupSoda, QrCode, Salad, ShoppingBag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { posCatalog } from "@/domains/pos/pos-data";

function money(value: number) {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value);
}

export default function OrderPage() {
  const featured = posCatalog.slice(0, 5);

  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-5xl gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">QR Ordering mock · PWA</p>
            <h1 className="text-2xl font-semibold md:text-3xl">Ordena en BaliBowlHouse</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge>Mock QR</Badge>
            <Badge variant="outline">Sin pago real</Badge>
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-[0.9fr_1.1fr]">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><QrCode className="size-4" /> Entrada por QR</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid aspect-square max-w-56 place-items-center rounded-md border border-border bg-secondary">
                <QrCode className="size-24 text-primary" />
              </div>
              <p className="text-sm text-muted-foreground">Simulación de ordering para mesa, pickup o WhatsApp Commerce futuro.</p>
              <Link href="/club" className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground">
                Ver Club Bali
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><ShoppingBag className="size-4" /> Menú mock</CardTitle></CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {featured.map((product) => (
                <div key={product.id} className="rounded-md border border-border p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">{product.name}</p>
                      <p className="mt-1 text-xs leading-5 text-muted-foreground">{product.description}</p>
                    </div>
                    {product.category === "Bebidas" ? <CupSoda className="size-4 text-primary" /> : <Salad className="size-4 text-primary" />}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Badge>{money(product.price)}</Badge>
                    <Badge variant="outline">{product.loyaltyPoints} pts</Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}
