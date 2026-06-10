export const roleNames = [
  "OWNER",
  "ADMIN",
  "MANAGER",
  "CASHIER",
  "KITCHEN",
  "BEVERAGE_STATION",
] as const;

export type RoleName = (typeof roleNames)[number];

export type PermissionDraft = {
  key: string;
  description: string;
};

export const permissionDrafts: PermissionDraft[] = [
  { key: "pos.operate", description: "Operar caja y crear pedidos." },
  { key: "kds.operate", description: "Actualizar tickets de cocina." },
  { key: "inventory.manage", description: "Administrar inventario y movimientos." },
  { key: "settings.manage", description: "Administrar configuración de sucursal." },
];
