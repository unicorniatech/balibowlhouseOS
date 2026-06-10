import type { DeliveryProviderAdapter, DeliveryProviderOrder } from "../providers/delivery-provider";

function createMockAdapter(provider: DeliveryProviderOrder["provider"]): DeliveryProviderAdapter {
  return {
    provider,
    async connect() {
      return { ok: true, mode: "mock" };
    },
    async fetchOrders() {
      return [
        {
          externalOrderId: `${provider}-MOCK-001`,
          provider,
          customerName: "Cliente delivery mock",
          items: [{ name: "Bali Bowl Salmón", quantity: 1 }],
          total: 189,
        },
      ];
    },
    async acceptOrder() {},
    async rejectOrder() {},
    async markReady() {},
    async markDelivered() {},
  };
}

export const uberEatsMockAdapter = createMockAdapter("UBER_EATS");
export const rappiMockAdapter = createMockAdapter("RAPPI");
export const didiFoodMockAdapter = createMockAdapter("DIDI_FOOD");

export const mockDeliveryAdapters = [uberEatsMockAdapter, rappiMockAdapter, didiFoodMockAdapter];
