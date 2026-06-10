export type OfflineOperation = "create" | "update" | "delete";

export type OfflineQueueItem = {
  id: string;
  entityName: string;
  entityId: string;
  operation: OfflineOperation;
  payload: unknown;
  createdAt: string;
  retryCount: number;
};

export type SyncResult = {
  status: "synced" | "queued" | "conflict";
  message: string;
};
