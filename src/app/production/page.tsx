import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export default function ProductionPage() {
  return (
    <ModulePlaceholder
      title="Producción"
      description="Lotes de producción, entradas, salidas y preparación anticipada."
      items={["ProductionBatch", "Inputs", "Outputs", "Salsas y toppings"]}
    />
  );
}
