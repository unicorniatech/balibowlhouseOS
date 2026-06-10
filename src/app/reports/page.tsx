import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export default function ReportsPage() {
  return (
    <ModulePlaceholder
      title="Reportes"
      description="Base para reportes de ventas, caja, inventario, producción, CRM y loyalty."
      items={["Ventas", "Cortes", "Inventario", "Clientes"]}
    />
  );
}
