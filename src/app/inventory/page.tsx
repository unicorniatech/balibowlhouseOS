import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export default function InventoryPage() {
  return (
    <ModulePlaceholder
      title="Inventario"
      description="Ingredientes, ubicaciones, stock, movimientos, merma y consumo automático."
      items={["Ingredientes", "Movimientos", "Stock por ubicación", "Puntos de reorden"]}
    />
  );
}
