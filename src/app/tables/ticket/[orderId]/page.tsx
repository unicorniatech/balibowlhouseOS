import Link from "next/link";
import { QrCode } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadQrTicketSnapshot } from "@/server/actions/qr-ordering-service";

export const dynamic = "force-dynamic";

type TicketPageProps = {
  params: Promise<{ orderId: string }>;
};

function money(value: number) {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value);
}

function MiniQr({ label, url }: { label: string; url: string }) {
  return (
    <div className="grid gap-2 text-center">
      <div className="grid aspect-square place-items-center rounded-md border border-border bg-[repeating-linear-gradient(45deg,var(--muted),var(--muted)_5px,transparent_5px,transparent_10px)]">
        <QrCode className="size-14 text-primary" />
      </div>
      <p className="text-xs font-medium">{label}</p>
      <p className="break-all text-[10px] text-muted-foreground">{url}</p>
    </div>
  );
}

export default async function QrTicketPage({ params }: TicketPageProps) {
  const { orderId } = await params;
  const snapshot = await loadQrTicketSnapshot(orderId);
  const order = snapshot.order;
  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-3xl gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Phase 5B · Ticket QR imprimible</p>
            <h1 className="text-2xl font-semibold">Ticket cliente QR</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={snapshot.connected ? "default" : "destructive"}>{snapshot.connected ? "DB conectada" : "Offline local"}</Badge>
            <Link href="/tables" className={buttonVariants({ variant: "secondary" })}>Mesas</Link>
          </div>
        </header>
        {!order ? (
          <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">Pedido no encontrado.</CardContent></Card>
        ) : (
          <Card className="print:border-none print:shadow-none">
            <CardHeader className="text-center">
              <CardTitle className="text-3xl">BaliBowlHouse</CardTitle>
              <p className="font-mono text-sm">Orden #{order.id.slice(-8)}</p>
              <div className="flex justify-center gap-2">
                <Badge>{order.tableName}</Badge>
                <Badge variant="outline">{order.qrStatus ?? order.status}</Badge>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="rounded-md border border-border p-3 text-sm">
                <p><span className="text-muted-foreground">Cliente:</span> {order.customerName ?? "Cliente mesa"}</p>
                <p><span className="text-muted-foreground">Notas:</span> {order.notes ?? "-"}</p>
              </div>
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="py-2">Item</th>
                    <th className="py-2 text-right">Cant.</th>
                    <th className="py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.name} className="border-b border-border/70">
                      <td className="py-3">
                        <p className="font-medium">{item.name}</p>
                        {item.notes ? <p className="text-xs text-muted-foreground">{item.notes}</p> : null}
                      </td>
                      <td className="py-3 text-right font-mono">{item.quantity}</td>
                      <td className="py-3 text-right font-mono">{money(item.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex items-center justify-between rounded-md border border-border p-3">
                <span className="font-semibold">Total</span>
                <span className="font-mono text-2xl font-semibold">{money(order.total)}</span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <MiniQr label="QR Club Bali" url={order.loyaltyQrUrl} />
                <MiniQr label="QR Reseña" url={order.reviewQrUrl} />
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  );
}
