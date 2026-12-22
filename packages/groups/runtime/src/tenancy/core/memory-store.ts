import type { TenantKey } from "./keys.js";
import type { TenantRecord, TenantStore } from "./types.js";

function copyRecord(record: TenantRecord): TenantRecord {
  return { ...record, meta: { ...record.meta } };
}

/**
 * In-memory tenant registry for tests and local development only.
 * Production uses the Drizzle store in a later milestone.
 */
export function createMemoryTenantStore(): TenantStore {
  const records = new Map<TenantKey, TenantRecord>();

  return {
    async get(key) {
      const record = records.get(key);
      return record ? copyRecord(record) : null;
    },
    async list() {
      return [...records.values()]
        .map(copyRecord)
        .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
    },
    async put(record) {
      records.set(record.key, copyRecord(record));
    },
    async remove(key) {
      records.delete(key);
    },
  };
}
