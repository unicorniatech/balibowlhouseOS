"use server";

import { loadCashShiftSnapshot } from "@/server/actions/cash-shift-service";
import { loadFinancialSnapshot } from "@/server/actions/financial-ops";
import { loadInventorySnapshot } from "@/server/actions/inventory-service";
import { loadLoyaltySnapshot } from "@/server/actions/customer-engagement";

export type CsvExport = {
  id: string;
  title: string;
  description: string;
  filename: string;
  rows: Array<Record<string, string | number | null>>;
};

export type ExportSnapshot = {
  connected: boolean;
  exports: CsvExport[];
};

export async function loadExportSnapshot(): Promise<ExportSnapshot> {
  const [cash, inventory, financial, loyalty] = await Promise.all([
    loadCashShiftSnapshot(),
    loadInventorySnapshot(),
    loadFinancialSnapshot(),
    loadLoyaltySnapshot(),
  ]);

  return {
    connected: cash.connected && inventory.connected && financial.connected && loyalty.connected,
    exports: [
      {
        id: "cash-cut",
        title: "CSV de corte",
        description: "Resumen de apertura, ventas, efectivo esperado y diferencia.",
        filename: "balibowlhouse-corte-caja.csv",
        rows: [
          {
            turno: cash.shift.id,
            apertura: cash.shift.openedAt,
            cierre: cash.shift.closedAt,
            fondo_inicial: cash.shift.openingAmount,
            efectivo_esperado: cash.totals.expectedCash,
            efectivo_contado: cash.shift.countedAmount,
            diferencia: cash.shift.varianceAmount,
            ventas_spei: cash.totals.speiSales,
            ventas_mercado_pago_mock: cash.totals.mercadoPagoSales,
          },
        ],
      },
      {
        id: "inventory-movements",
        title: "CSV de movimientos inventario",
        description: "Movimientos recientes con referencia, costo y fecha.",
        filename: "balibowlhouse-inventario-movimientos.csv",
        rows: inventory.movements.map((movement) => ({
          tipo: movement.type,
          ingrediente: movement.ingredientName,
          cantidad: movement.quantity,
          unidad: movement.unit,
          costo_unitario: movement.unitCost,
          referencia: movement.reference,
          usuario: movement.userName,
          fecha: movement.createdAt,
        })),
      },
      {
        id: "purchases",
        title: "CSV de compras",
        description: "Órdenes de compra, estatus y costos estimado/real.",
        filename: "balibowlhouse-compras.csv",
        rows: financial.purchaseOrders.map((order) => ({
          orden: order.id,
          proveedor: order.supplierName,
          estado: order.status,
          fecha: order.createdAt,
          estimado: order.estimatedTotal,
          real: order.actualTotal,
          observaciones: order.notes,
        })),
      },
      {
        id: "costs",
        title: "CSV de costos",
        description: "Historial de variación por ingrediente y proveedor.",
        filename: "balibowlhouse-costos.csv",
        rows: financial.costHistory.map((row) => ({
          ingrediente: row.ingredientName,
          proveedor: row.supplierName,
          costo_anterior: row.previousCost,
          costo_nuevo: row.newCost,
          cantidad: row.quantity,
          costo_unitario: row.unitCost,
          fecha: row.createdAt,
        })),
      },
      {
        id: "loyalty",
        title: "CSV de loyalty",
        description: "Clientes, puntos actuales, nivel y gasto total.",
        filename: "balibowlhouse-loyalty.csv",
        rows: loyalty.customers.map((customer) => ({
          cliente: customer.name,
          telefono: customer.phone,
          puntos: customer.points,
          nivel: customer.tier,
          segmento: customer.segment,
          gasto_total: customer.totalSpend,
        })),
      },
    ],
  };
}
