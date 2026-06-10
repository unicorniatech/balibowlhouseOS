import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export default function ClubPage() {
  return (
    <ModulePlaceholder
      title="Club BaliBowlHouse"
      description="Customer PWA para perfil, puntos, historial y WhatsApp commerce futuro."
      items={["Perfil cliente", "Puntos", "Historial", "WhatsApp handoff mock"]}
    />
  );
}
