import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export default function MobileApiPage() {
  return (
    <ModulePlaceholder
      title="Mobile API"
      description="Espacio reservado para endpoints consumidos por PWA, QR, WhatsApp y dispositivos internos."
      items={["Route handlers", "Mock responses", "Sync contracts", "No credenciales reales"]}
    />
  );
}
