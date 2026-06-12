import Link from "next/link";
import { AlertTriangle, BarChart3 } from "lucide-react";
import { ModulePlaceholder } from "@/components/shell/module-placeholder";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadInventorySnapshot } from "@/server/actions/inventory-service";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const inventory = await loadInventorySnapshot();
  return (
    <div className="space-y-4">
      <ModulePlaceholder
        title="Reportes"
        description="Base para reportes de ventas, caja, inventario, producción, CRM y loyalty."
        items={["Ventas", "Cortes", "Inventario", "Clientes"]}
      />
      <section className="mx-auto grid w-full max-w-7xl gap-3 px-4 md:grid-cols-3 md:px-6">
        {inventory.alerts.slice(0, 3).map((ingredient) => (
          <Card key={ingredient.id}>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-sm capitalize">{ingredient.name}</CardTitle>
              <AlertTriangle className="size-4 text-primary" />
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Alerta inventario</span>
              <Badge variant={ingredient.status === "CRITICAL" ? "destructive" : "secondary"}>{ingredient.status === "CRITICAL" ? "Crítico" : "Bajo"}</Badge>
            </CardContent>
          </Card>
        ))}
      </section>
      <div className="fixed bottom-4 left-1/2 z-10 -translate-x-1/2">
        <Link href="/reports/operational-cut" className={buttonVariants({ variant: "default" })}>
          <BarChart3 className="size-4" />
          Corte operativo
        </Link>
      </div>
    </div>
  );
}
