export const roles = ["OWNER", "ADMIN", "MANAGER", "CASHIER", "KITCHEN", "BEVERAGE_STATION", "INVENTORY", "FINANCE"] as const;

export type AppRole = (typeof roles)[number];

export const demoUsers: Array<{ id: string; name: string; email: string; role: AppRole }> = [
  { id: "user_owner_mock", name: "Oli Owner", email: "owner@balibowlhouse.mock", role: "OWNER" },
  { id: "user_admin_mock", name: "Ana Admin", email: "admin@balibowlhouse.mock", role: "ADMIN" },
  { id: "user_manager_mock", name: "Mau Manager", email: "manager@balibowlhouse.mock", role: "MANAGER" },
  { id: "user_cashier_mock", name: "Sofi Caja", email: "caja@balibowlhouse.mock", role: "CASHIER" },
  { id: "user_kitchen_mock", name: "Leo Cocina", email: "cocina@balibowlhouse.mock", role: "KITCHEN" },
  { id: "user_beverage_mock", name: "Nico Barra", email: "barra@balibowlhouse.mock", role: "BEVERAGE_STATION" },
  { id: "user_inventory_mock", name: "Iris Inventario", email: "inventario@balibowlhouse.mock", role: "INVENTORY" },
  { id: "user_finance_mock", name: "Fede Finanzas", email: "finanzas@balibowlhouse.mock", role: "FINANCE" },
];

export type PermissionKey =
  | "pos.access"
  | "tables.access"
  | "kds.access"
  | "beverages.access"
  | "inventory.access"
  | "inventory.manage"
  | "purchases.access"
  | "purchases.manage"
  | "suppliers.access"
  | "suppliers.manage"
  | "costs.access"
  | "crm.access"
  | "loyalty.access"
  | "reviews.access"
  | "finance.access"
  | "finance.reconcile"
  | "reports.access"
  | "settings.access"
  | "audit.access"
  | "cashShift.close"
  | "exports.access";

const allPermissions: PermissionKey[] = [
  "pos.access",
  "tables.access",
  "kds.access",
  "beverages.access",
  "inventory.access",
  "inventory.manage",
  "purchases.access",
  "purchases.manage",
  "suppliers.access",
  "suppliers.manage",
  "costs.access",
  "crm.access",
  "loyalty.access",
  "reviews.access",
  "finance.access",
  "finance.reconcile",
  "reports.access",
  "settings.access",
  "audit.access",
  "cashShift.close",
  "exports.access",
];

export const rolePermissions: Record<AppRole, PermissionKey[]> = {
  OWNER: allPermissions,
  ADMIN: allPermissions.filter((permission) => permission !== "settings.access"),
  MANAGER: ["pos.access", "tables.access", "kds.access", "beverages.access", "inventory.access", "purchases.access", "suppliers.access", "crm.access", "loyalty.access", "reviews.access", "reports.access", "cashShift.close", "exports.access"],
  CASHIER: ["pos.access", "tables.access", "cashShift.close", "reports.access"],
  KITCHEN: ["kds.access"],
  BEVERAGE_STATION: ["beverages.access"],
  INVENTORY: ["inventory.access", "inventory.manage", "purchases.access", "suppliers.access", "costs.access", "reports.access", "exports.access"],
  FINANCE: ["finance.access", "finance.reconcile", "purchases.access", "suppliers.access", "costs.access", "reports.access", "audit.access", "cashShift.close", "exports.access"],
};

export function hasPermission(role: AppRole, permission: PermissionKey) {
  return rolePermissions[role]?.includes(permission) ?? false;
}

export const protectedRoutes: Array<{ prefix: string; permission: PermissionKey }> = [
  { prefix: "/finance/reconciliation", permission: "finance.reconcile" },
  { prefix: "/finance", permission: "finance.access" },
  { prefix: "/cost-history", permission: "costs.access" },
  { prefix: "/tables", permission: "tables.access" },
  { prefix: "/suppliers", permission: "suppliers.access" },
  { prefix: "/purchases", permission: "purchases.access" },
  { prefix: "/inventory", permission: "inventory.access" },
  { prefix: "/crm", permission: "crm.access" },
  { prefix: "/loyalty", permission: "loyalty.access" },
  { prefix: "/reviews", permission: "reviews.access" },
  { prefix: "/report", permission: "reports.access" },
  { prefix: "/reports", permission: "reports.access" },
  { prefix: "/audit", permission: "audit.access" },
  { prefix: "/cash-shift", permission: "cashShift.close" },
  { prefix: "/exports", permission: "exports.access" },
  { prefix: "/settings", permission: "settings.access" },
  { prefix: "/kds", permission: "kds.access" },
  { prefix: "/beverages", permission: "beverages.access" },
  { prefix: "/pos", permission: "pos.access" },
];
