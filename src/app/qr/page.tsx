import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export default function QrPage() {
  return (
    <ModulePlaceholder
      title="QR Ordering"
      description="Simulación de sesiones QR por mesa, sin generación real de QR en esta fase."
      items={["QrSession", "Mesa", "Token mock", "Pedido simulado"]}
    />
  );
}
