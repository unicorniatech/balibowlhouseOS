import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { ModulePlaceholder } from "@/components/shell/module-placeholder";
import { buttonVariants } from "@/components/ui/button";

export default function ReportsPage() {
  return (
    <div>
      <ModulePlaceholder
        title="Reportes"
        description="Base para reportes de ventas, caja, inventario, producción, CRM y loyalty."
        items={["Ventas", "Cortes", "Inventario", "Clientes"]}
      />
      <div className="fixed bottom-4 left-1/2 z-10 -translate-x-1/2">
        <Link href="/reports/operational-cut" className={buttonVariants({ variant: "default" })}>
          <BarChart3 className="size-4" />
          Corte operativo
        </Link>
      </div>
    </div>
  );
}
