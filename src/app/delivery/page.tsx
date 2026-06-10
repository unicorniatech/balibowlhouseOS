import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export default function DeliveryPage() {
  return (
    <ModulePlaceholder
      title="Delivery Hub"
      description="Conectores mock para Uber Eats, Rappi y DiDi Food bajo interfaces reemplazables."
      items={["Uber Eats mock adapter", "Rappi mock adapter", "DiDi Food mock adapter", "Logs de integración"]}
    />
  );
}
