"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { posCatalog, posTables, type PosProduct } from "@/domains/pos/pos-data";

export type CartItem = {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  station: PosProduct["station"];
  routeTarget: PosProduct["routeTarget"];
  loyaltyPoints: number;
};

export type OperationalStatus = "PENDING" | "PREPARING" | "READY" | "DELIVERED";

export type StationTicket = {
  id: string;
  orderId: string;
  station: "KITCHEN" | "BEVERAGE";
  status: OperationalStatus;
  items: CartItem[];
  createdAt: string;
  updatedAt: string;
};

export type CashShiftState = {
  id: string;
  status: "OPEN" | "CLOSED";
  openingAmount: number;
  openedAt: string;
  closedAt?: string;
  expectedAmount?: number;
};

export type PosPayment = {
  method: "CASH" | "SPEI_TRANSFER";
  status: "PENDING" | "VERIFIED" | "MANUAL_REVIEW";
  reference?: string;
};

export type PosCustomerDraft = {
  name?: string;
  phone?: string;
};

export type PosOrder = {
  id: string;
  tableId: string;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  items: CartItem[];
  subtotal: number;
  total: number;
  loyaltyPoints: number;
  payment: PosPayment;
  status: OperationalStatus;
  source?: "POS" | "QR_ORDER" | "QR" | "WHATSAPP" | "UBER_EATS" | "RAPPI" | "DIDI_FOOD";
  qrStatus?: string;
  notes?: string;
  createdAt: string;
};

export type PosPrintJob = {
  id: string;
  orderId: string;
  status: "QUEUED" | "PRINTED";
  template: "CUSTOMER_TICKET";
  loyaltyQrUrl: string;
  reviewQrUrl: string;
  createdAt: string;
};

type PosState = {
  catalog: PosProduct[];
  selectedCategory: PosProduct["category"] | "Todo";
  tables: typeof posTables;
  selectedTableId: string;
  cart: CartItem[];
  cashShift: CashShiftState | null;
  orders: PosOrder[];
  stationTickets: StationTicket[];
  printJobs: PosPrintJob[];
  selectedOrderId: string | null;
  persistenceMode: "local" | "prisma" | "error";
  lastPersistenceMessage: string | null;
  setCategory: (category: PosState["selectedCategory"]) => void;
  selectTable: (tableId: string) => void;
  addProduct: (product: PosProduct) => void;
  decrementProduct: (productId: string) => void;
  removeProduct: (productId: string) => void;
  clearCart: () => void;
  openCashShift: (openingAmount: number) => void;
  closeCashShift: () => void;
  checkout: (method: PosPayment["method"], customer?: PosCustomerDraft) => void;
  verifySpeiPayment: (orderId: string) => void;
  markPrintJobPrinted: (printJobId: string) => void;
  updateStationTicketStatus: (ticketId: string, status: OperationalStatus) => void;
  markOrderDelivered: (orderId: string) => void;
  resetDemo: () => void;
  seedDemoOrder: (status: "spei" | "verified") => void;
  hydratePersistedSnapshot: (snapshot: {
    orders: PosOrder[];
    stationTickets: StationTicket[];
    printJobs: PosPrintJob[];
    cashShift: CashShiftState | null;
  }) => void;
  setPersistenceResult: (mode: "local" | "prisma" | "error", message: string) => void;
};

function createId(prefix: string) {
  const random = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
  return `${prefix}_${random}`;
}

function nowIso() {
  return new Date().toISOString();
}

function cartSubtotal(cart: CartItem[]) {
  return cart.reduce((total, item) => total + item.price * item.quantity, 0);
}

function loyaltyPointsForAmount(amount: number) {
  return Math.floor(amount / 10);
}

function stationItems(cart: CartItem[], station: StationTicket["station"]) {
  return cart.filter((item) => item.routeTarget === station || item.routeTarget === "BOTH");
}

function createStationTickets(orderId: string, cart: CartItem[]): StationTicket[] {
  const createdAt = nowIso();
  return (["KITCHEN", "BEVERAGE"] as const)
    .map((station) => ({
      id: createId(station === "KITCHEN" ? "kitchen_ticket" : "beverage_ticket"),
      orderId,
      station,
      status: "PENDING" as OperationalStatus,
      items: stationItems(cart, station),
      createdAt,
      updatedAt: createdAt,
    }))
    .filter((ticket) => ticket.items.length > 0);
}

function aggregateOrderStatus(tickets: StationTicket[]): OperationalStatus {
  if (tickets.length === 0) return "PENDING";
  if (tickets.every((ticket) => ticket.status === "DELIVERED")) return "DELIVERED";
  if (tickets.every((ticket) => ticket.status === "READY" || ticket.status === "DELIVERED")) return "READY";
  if (tickets.some((ticket) => ticket.status === "PREPARING" || ticket.status === "READY" || ticket.status === "DELIVERED")) {
    return "PREPARING";
  }
  return "PENDING";
}

export const usePosStore = create<PosState>()(
  persist(
    (set) => ({
      catalog: posCatalog,
      selectedCategory: "Todo",
      tables: posTables,
      selectedTableId: "t1",
      cart: [],
      cashShift: null,
      orders: [],
      stationTickets: [],
      printJobs: [],
      selectedOrderId: null,
      persistenceMode: "local",
      lastPersistenceMessage: null,
      setCategory: (category) => set({ selectedCategory: category }),
      selectTable: (tableId) => set({ selectedTableId: tableId }),
      addProduct: (product) =>
        set((state) => {
          const existing = state.cart.find((item) => item.productId === product.id);
          if (existing) {
            return {
              cart: state.cart.map((item) =>
                item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item,
              ),
            };
          }
          return {
            cart: [
              ...state.cart,
              {
                productId: product.id,
                name: product.name,
                price: product.price,
                quantity: 1,
                station: product.station,
                routeTarget: product.routeTarget,
                loyaltyPoints: product.loyaltyPoints,
              },
            ],
          };
        }),
      decrementProduct: (productId) =>
        set((state) => ({
          cart: state.cart
            .map((item) => (item.productId === productId ? { ...item, quantity: item.quantity - 1 } : item))
            .filter((item) => item.quantity > 0),
        })),
      removeProduct: (productId) => set((state) => ({ cart: state.cart.filter((item) => item.productId !== productId) })),
      clearCart: () => set({ cart: [] }),
      openCashShift: (openingAmount) =>
        set({
          cashShift: {
            id: createId("shift"),
            status: "OPEN",
            openingAmount,
            openedAt: nowIso(),
          },
        }),
      closeCashShift: () =>
        set((state) => {
          if (!state.cashShift) return state;
          const cashSales = state.orders
            .filter((order) => order.payment.method === "CASH")
            .reduce((total, order) => total + order.total, 0);
          return {
            cashShift: {
              ...state.cashShift,
              status: "CLOSED",
              closedAt: nowIso(),
              expectedAmount: state.cashShift.openingAmount + cashSales,
            },
          };
        }),
      checkout: (method, customer) =>
        set((state) => {
          if (!state.cashShift || state.cashShift.status !== "OPEN" || state.cart.length === 0) return state;
          const subtotal = cartSubtotal(state.cart);
          const orderId = createId("order");
          const phone = customer?.phone?.trim();
          const name = customer?.name?.trim();
          const order: PosOrder = {
            id: orderId,
            tableId: state.selectedTableId,
            customerName: name || undefined,
            customerPhone: phone || undefined,
            items: state.cart,
            subtotal,
            total: subtotal,
            loyaltyPoints: loyaltyPointsForAmount(subtotal),
            payment: {
              method,
              status: method === "CASH" ? "VERIFIED" : "MANUAL_REVIEW",
              reference: method === "SPEI_TRANSFER" ? `SPEI-${orderId.slice(-6).toUpperCase()}` : undefined,
            },
            status: "PENDING",
            source: "POS",
            createdAt: nowIso(),
          };
          const stationTickets = createStationTickets(orderId, state.cart);
          const printJob: PosPrintJob = {
            id: createId("print"),
            orderId,
            status: "QUEUED",
            template: "CUSTOMER_TICKET",
            loyaltyQrUrl: `/club?order=${orderId}`,
            reviewQrUrl: `/reviews?order=${orderId}`,
            createdAt: nowIso(),
          };
          return {
            orders: [order, ...state.orders],
            stationTickets: [...stationTickets, ...state.stationTickets],
            printJobs: [printJob, ...state.printJobs],
            selectedOrderId: orderId,
            cart: [],
          };
        }),
      verifySpeiPayment: (orderId) =>
        set((state) => ({
          orders: state.orders.map((order) =>
            order.id === orderId
              ? { ...order, payment: { ...order.payment, status: "VERIFIED" }, status: "PENDING" }
              : order,
          ),
        })),
      markPrintJobPrinted: (printJobId) =>
        set((state) => ({
          printJobs: state.printJobs.map((job) => (job.id === printJobId ? { ...job, status: "PRINTED" } : job)),
        })),
      updateStationTicketStatus: (ticketId, status) =>
        set((state) => {
          const updatedTickets = state.stationTickets.map((ticket) =>
            ticket.id === ticketId ? { ...ticket, status, updatedAt: nowIso() } : ticket,
          );
          const changedTicket = updatedTickets.find((ticket) => ticket.id === ticketId);
          if (!changedTicket) return { stationTickets: updatedTickets };
          const orderTickets = updatedTickets.filter((ticket) => ticket.orderId === changedTicket.orderId);
          const nextOrderStatus = aggregateOrderStatus(orderTickets);
          return {
            stationTickets: updatedTickets,
            orders: state.orders.map((order) =>
              order.id === changedTicket.orderId ? { ...order, status: nextOrderStatus } : order,
            ),
          };
        }),
      markOrderDelivered: (orderId) =>
        set((state) => ({
          stationTickets: state.stationTickets.map((ticket) =>
            ticket.orderId === orderId ? { ...ticket, status: "DELIVERED", updatedAt: nowIso() } : ticket,
          ),
          orders: state.orders.map((order) => (order.id === orderId ? { ...order, status: "DELIVERED" } : order)),
        })),
      resetDemo: () =>
        set({
          selectedCategory: "Todo",
          selectedTableId: "t1",
          cart: [],
          cashShift: null,
          orders: [],
          stationTickets: [],
          printJobs: [],
          selectedOrderId: null,
          persistenceMode: "local",
          lastPersistenceMessage: "Demo reiniciado localmente.",
        }),
      seedDemoOrder: (status) => {
        const orderId = createId("order_demo");
        const items: CartItem[] = [
          {
            productId: "bali-bowl-salmon",
            name: "Bali Bowl Salmón",
            price: 189,
            quantity: 1,
            station: "Cocina",
            routeTarget: "KITCHEN",
            loyaltyPoints: 19,
          },
          {
            productId: "matcha-limon",
            name: "Matcha Limón",
            price: 79,
            quantity: 1,
            station: "Barra",
            routeTarget: "BEVERAGE",
          loyaltyPoints: 8,
          },
        ];
        const total = cartSubtotal(items);
        const order: PosOrder = {
          id: orderId,
          tableId: "t1",
          customerName: "Mariana Club",
          customerPhone: "+525512345678",
          items,
          subtotal: total,
          total,
          loyaltyPoints: loyaltyPointsForAmount(total),
          payment: {
            method: "SPEI_TRANSFER",
            status: status === "verified" ? "VERIFIED" : "MANUAL_REVIEW",
            reference: `SPEI-${orderId.slice(-6).toUpperCase()}`,
          },
            status: "PENDING",
            source: "POS",
            createdAt: nowIso(),
          };
        const stationTickets = createStationTickets(orderId, items);
        set({
          selectedCategory: "Todo",
          selectedTableId: "t1",
          cart: [],
          cashShift: {
            id: createId("shift_demo"),
            status: "OPEN",
            openingAmount: 1500,
            openedAt: nowIso(),
          },
          orders: [order],
          stationTickets,
          printJobs: [
            {
              id: createId("print_demo"),
              orderId,
              status: "QUEUED",
              template: "CUSTOMER_TICKET",
              loyaltyQrUrl: `/club?order=${orderId}`,
              reviewQrUrl: `/reviews?order=${orderId}`,
              createdAt: nowIso(),
            },
          ],
          selectedOrderId: orderId,
          persistenceMode: "local",
          lastPersistenceMessage: "Demo cargado en estado local.",
        });
      },
      hydratePersistedSnapshot: (snapshot) =>
        set(() => {
          if (snapshot.orders.length === 0) {
            return {
              persistenceMode: "prisma",
              lastPersistenceMessage: "DB conectada; no hay pedidos persistidos todavía.",
            };
          }
          return {
            orders: snapshot.orders,
            stationTickets: snapshot.stationTickets,
            printJobs: snapshot.printJobs,
            cashShift: snapshot.cashShift,
            selectedOrderId: snapshot.orders[0]?.id ?? null,
            persistenceMode: "prisma",
            lastPersistenceMessage: "DB conectada; datos cargados desde Prisma.",
          };
        }),
      setPersistenceResult: (mode, message) => set({ persistenceMode: mode, lastPersistenceMessage: message }),
    }),
    {
      name: "balibowlhouse.pos.phase1a",
      partialize: (state) => ({
        selectedCategory: state.selectedCategory,
        selectedTableId: state.selectedTableId,
        cart: state.cart,
        cashShift: state.cashShift,
        orders: state.orders,
        stationTickets: state.stationTickets,
        printJobs: state.printJobs,
        selectedOrderId: state.selectedOrderId,
        persistenceMode: state.persistenceMode,
        lastPersistenceMessage: state.lastPersistenceMessage,
      }),
    },
  ),
);

export function selectCurrentTicket(state: PosState) {
  const selectedOrder = state.orders.find((order) => order.id === state.selectedOrderId) ?? state.orders[0];
  if (!selectedOrder) return null;
  const printJob = state.printJobs.find((job) => job.orderId === selectedOrder.id);
  const table = state.tables.find((item) => item.id === selectedOrder.tableId);
  return { order: selectedOrder, printJob, table };
}

export function formatMxCurrency(value: number) {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value);
}
