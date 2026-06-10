import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export default function OrderPage() {
  return (
    <ModulePlaceholder
      title="Order PWA"
      description="Pedido web para clientes por QR o WhatsApp, sin app móvil tradicional."
      items={["Menú mock", "Carrito futuro", "Mesa o pickup", "Pago mock"]}
    />
  );
}
