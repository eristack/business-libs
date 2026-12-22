import type { TenantKey } from "./keys.js";

export type TenantStatus = "provisioning" | "active" | "suspended" | "deleting";

export type TenantRecord = {
  key: TenantKey;
  name: string;
  status: TenantStatus;
  createdAt: string;
  updatedAt: string;
  meta: Record<string, unknown>;
};

export interface TenantStore {
  get(key: TenantKey): Promise<TenantRecord | null>;
  list(): Promise<TenantRecord[]>;
  put(record: TenantRecord): Promise<void>;
  remove(key: TenantKey): Promise<void>;
}

export interface TenantStorage<Handle> {
  connect(key: TenantKey): Promise<Handle>;
  close(handle: Handle): Promise<void>;
  create(key: TenantKey): Promise<void>;
  migrate(key: TenantKey): Promise<{ applied: number }>;
  drop(key: TenantKey): Promise<void>;
  withLock<T>(key: TenantKey, fn: () => Promise<T>): Promise<T>;
}
