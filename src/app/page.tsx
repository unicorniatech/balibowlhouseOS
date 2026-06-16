import Link from "next/link";
import {
  BadgeCheck,
  Archive,
  Boxes,
  ChefHat,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  Download,
  History,
  Landmark,
  MessageCircle,
  Network,
  Printer,
  QrCode,
  ShieldCheck,
  Star,
  Truck,
  WalletCards,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { branding } from "@/lib/branding";
import { mockMenu, mockMetrics, mockModules } from "@/lib/mock-data/foundation";

const moduleLinks = [
  { href: "/pos", label: "POS", icon: CreditCard },
  { href: "/tables", label: "Mesas QR", icon: QrCode },
  { href: "/kds", label: "KDS", icon: ChefHat },
  { href: "/beverages", label: "Barra", icon: ClipboardList },
  { href: "/delivery", label: "Delivery", icon: Truck },
  { href: "/inventory", label: "Inventario", icon: Boxes },
  { href: "/purchases", label: "Compras", icon: ClipboardList },
  { href: "/suppliers", label: "Proveedores", icon: Truck },
  { href: "/finance", label: "Finanzas", icon: Landmark },
  { href: "/finance/reconciliation", label: "Conciliación SPEI", icon: Landmark },
  { href: "/cash-shift", label: "Corte caja", icon: WalletCards },
  { href: "/ops/checklist", label: "Checklist ops", icon: ClipboardCheck },
  { href: "/ops/lan", label: "Estado LAN", icon: Network },
  { href: "/ops/backup", label: "Backup local", icon: Archive },
  { href: "/audit", label: "Auditoría", icon: ShieldCheck },
  { href: "/exports", label: "Exportables", icon: Download },
  { href: "/cost-history", label: "Costos", icon: History },
  { href: "/reviews", label: "Reviews", icon: Star },
  { href: "/club", label: "Club", icon: BadgeCheck },
  { href: "/order", label: "Order PWA", icon: QrCode },
  { href: "/settings", label: "Settings", icon: Printer },
  { href: "/mobile-api", label: "Mobile API", icon: MessageCircle },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="border-b border-border">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-5 py-8 md:px-8">
          <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="grid size-11 place-items-center rounded-md bg-primary text-sm font-semibold text-primary-foreground">
                  {branding.logoPlaceholder}
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{branding.locale} foundation</p>
                  <h1 className="text-3xl font-semibold tracking-normal md:text-5xl">{branding.name} OS</h1>
                </div>
              </div>
              <p className="max-w-2xl text-base leading-7 text-muted-foreground">
                {branding.tagline} Esta fase deja arquitectura, datos mock, rutas y contratos listos
                para crecer sin conectar APIs reales todavía.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">Offline first</Badge>
              <Badge variant="secondary">Local first</Badge>
              <Badge variant="secondary">Multi-sucursal</Badge>
              <Badge variant="secondary">SaaS-ready</Badge>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-4">
            {mockMetrics.map((metric) => (
              <Card key={metric.label}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">{metric.label}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-semibold">{metric.value}</div>
                  <p className="mt-1 text-xs text-muted-foreground">{metric.detail}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-7xl gap-6 px-5 py-8 md:grid-cols-[1.25fr_0.75fr] md:px-8">
        <Card>
          <CardHeader>
            <CardTitle>Mapa operativo</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {moduleLinks.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} className={buttonVariants({ variant: "secondary", className: "justify-start" })}>
                <Icon className="size-4" />
                {label}
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Menú mock</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {mockMenu.map((item) => (
              <div key={item.id} className="space-y-2">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-xs text-muted-foreground">{item.station}</p>
                  </div>
                  <Badge>${item.price}</Badge>
                </div>
                <p className="text-xs leading-5 text-muted-foreground">{item.ingredients.join(", ")}</p>
                <Separator />
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      <section className="mx-auto w-full max-w-7xl px-5 pb-10 md:px-8">
        <Card>
          <CardHeader>
            <CardTitle>Foundation entregable</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {mockModules.map((module) => (
              <Badge key={module} variant="outline">
                {module}
              </Badge>
            ))}
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
