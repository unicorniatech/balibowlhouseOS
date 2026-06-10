"use client";

import { create } from "zustand";
import type { OfflineQueueItem } from "@/lib/offline/offline-contracts";

type OfflineState = {
  isOnline: boolean;
  queue: OfflineQueueItem[];
  setOnline: (isOnline: boolean) => void;
  enqueue: (item: OfflineQueueItem) => void;
  clearQueue: () => void;
};

export const useOfflineStore = create<OfflineState>((set) => ({
  isOnline: true,
  queue: [],
  setOnline: (isOnline) => set({ isOnline }),
  enqueue: (item) => set((state) => ({ queue: [...state.queue, item] })),
  clearQueue: () => set({ queue: [] }),
}));
