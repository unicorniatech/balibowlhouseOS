export type DeliveryProviderOrder = {
  externalOrderId: string;
  provider: "UBER_EATS" | "RAPPI" | "DIDI_FOOD";
  customerName: string;
  items: Array<{ name: string; quantity: number }>;
  total: number;
};

export interface DeliveryProviderAdapter {
  provider: DeliveryProviderOrder["provider"];
  connect(): Promise<{ ok: true; mode: "mock" }>;
  fetchOrders(): Promise<DeliveryProviderOrder[]>;
  acceptOrder(externalOrderId: string): Promise<void>;
  rejectOrder(externalOrderId: string, reason: string): Promise<void>;
  markReady(externalOrderId: string): Promise<void>;
  markDelivered(externalOrderId: string): Promise<void>;
}
