import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export default function CrmPage() {
  return (
    <ModulePlaceholder
      title="CRM"
      description="Clientes, eventos, historial, embajadores, referidos y tracking de reseñas."
      items={["Customer", "CustomerEvent", "Referral", "CustomerReviewIntent"]}
    />
  );
}
