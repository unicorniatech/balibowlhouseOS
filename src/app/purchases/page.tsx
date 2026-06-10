import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export default function PurchasesPage() {
  return (
    <ModulePlaceholder
      title="Compras"
      description="Proveedores, órdenes de compra, recepción y OCR mock para facturas."
      items={["Supplier", "PurchaseOrder", "GoodsReceipt", "OCR mock"]}
    />
  );
}
