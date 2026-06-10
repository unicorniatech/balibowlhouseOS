import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export default function CustomerDisplayPage() {
  return (
    <ModulePlaceholder
      title="Pantalla Clientes"
      description="Estados visibles para cliente: pendiente, preparando, listo y entregado."
      items={["Pendiente", "Preparando", "Listo", "Entregado"]}
    />
  );
}
