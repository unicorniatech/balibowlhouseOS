import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export default function KdsPage() {
  return (
    <ModulePlaceholder
      title="Kitchen Display System"
      description="Tickets de cocina, estados de preparación, prioridades y routing por estación."
      items={["Pendiente", "Preparando", "Listo", "Consumo automático por receta"]}
    />
  );
}
