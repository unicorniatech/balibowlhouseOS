import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export default function BeveragesPage() {
  return (
    <ModulePlaceholder
      title="Barra de Bebidas"
      description="Estación explícita para bebidas, impresión separada y routing independiente del KDS."
      items={["BeverageStation", "Tickets de barra", "Productos dual-route", "Cola offline"]}
    />
  );
}
