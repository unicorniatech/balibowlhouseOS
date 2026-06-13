export const roleNames = [
  "OWNER",
  "ADMIN",
  "MANAGER",
  "CASHIER",
  "KITCHEN",
  "BEVERAGE_STATION",
  "INVENTORY",
  "FINANCE",
] as const;

export type RoleName = (typeof roleNames)[number];

export type PermissionDraft = {
  key: string;
  description: string;
};

export const permissionDrafts: PermissionDraft[] = [
  { key: "pos.operate", description: "Operar caja y crear pedidos." },
  { key: "kds.operate", description: "Actualizar tickets de cocina." },
  { key: "beverages.operate", description: "Actualizar tickets de barra." },
  { key: "inventory.manage", description: "Administrar inventario y movimientos." },
  { key: "purchases.manage", description: "Crear y recibir compras." },
  { key: "suppliers.manage", description: "Crear y actualizar proveedores." },
  { key: "costs.view", description: "Consultar costos e historial de variaciones." },
  { key: "finance.reconcile", description: "Conciliar SPEI, cortes y reportes financieros." },
  { key: "audit.view", description: "Consultar auditoría operativa." },
  { key: "exports.download", description: "Descargar exportables CSV mock." },
  { key: "settings.manage", description: "Administrar configuración de sucursal." },
];
