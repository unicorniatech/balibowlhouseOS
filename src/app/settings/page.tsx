import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export default function SettingsPage() {
  return (
    <ModulePlaceholder
      title="Settings"
      description="Configuración de tenant, sucursales, roles, estaciones, impresoras y branding mock."
      items={["Roles extensibles", "Sucursales", "Printers", "Routing rules"]}
    />
  );
}
