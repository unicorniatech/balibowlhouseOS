import { MonitorSmartphone, Network } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CopyUrlButton } from "@/components/domain/copy-url-button";
import { getDetectedLanAddresses, getLocalRuntimeConfig, localLanUrl } from "@/lib/local-runtime";

export const dynamic = "force-dynamic";

const links = [
  ["POS", "/pos"],
  ["KDS", "/kds"],
  ["Barra", "/beverages"],
  ["Customer Display", "/customer-display"],
  ["Mesas", "/tables"],
  ["QR Mesa 1", "/order?table=1"],
  ["QR Mesa 2", "/order?table=2"],
  ["QR Mesa 3", "/order?table=3"],
  ["QR Mesa 4", "/order?table=4"],
] as const;

export default function OpsLanPage() {
  const config = getLocalRuntimeConfig();
  const addresses = getDetectedLanAddresses();
  const checklist = [
    "Computadora principal conectada al WiFi del restaurante",
    "Tablets y pantallas en la misma red WiFi",
    "LAN_HOST configurado con la IP local correcta",
    "Firewall de Windows permite Node.js en red privada",
    "Pantallas abiertas en modo pantalla completa",
  ];

  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6">
      <div className="mx-auto grid w-full max-w-6xl gap-4">
        <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Operacion piloto local</p>
            <h1 className="flex items-center gap-2 text-2xl font-semibold md:text-3xl">
              <Network className="size-6 text-primary" />
              Estado LAN
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge>{config.lanHost}</Badge>
            <Badge variant="outline">{config.appMode}</Badge>
          </div>
        </header>

        <section className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="grid gap-4">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><MonitorSmartphone className="size-4" /> IP local detectada</CardTitle></CardHeader>
              <CardContent className="grid gap-2 text-sm">
                <p><span className="text-muted-foreground">LAN_HOST configurado:</span> {config.lanHost}</p>
                {addresses.length ? addresses.map((item) => (
                  <p key={`${item.name}-${item.address}`} className="rounded-md border border-border p-2 font-mono text-xs">{item.name}: {item.address}</p>
                )) : <p className="text-muted-foreground">No se detecto IPv4 LAN activa.</p>}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Checklist de conectividad</CardTitle></CardHeader>
              <CardContent className="grid gap-2 text-sm">
                {checklist.map((item) => (
                  <div key={item} className="rounded-md border border-border p-3">{item}</div>
                ))}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader><CardTitle>URLs para tablets y pantallas</CardTitle></CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {links.map(([label, path]) => {
                const url = localLanUrl(path);
                return (
                  <div key={path} className="rounded-md border border-border p-3">
                    <p className="font-medium">{label}</p>
                    <p className="mt-1 break-all font-mono text-xs text-muted-foreground">{url}</p>
                    <div className="mt-3"><CopyUrlButton value={url} /></div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}
