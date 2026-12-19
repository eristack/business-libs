import { createIndexedDbBackseatStore } from "../../../store/index.js";
import type { LedgerEntryStore } from "@eristack/business/hash-chained-ledger";
import { createBackseatLedgerStore } from "../ledger-store.js";

export type CreateIndexedDbHashChainedLedgerStoresOptions = {
  dbName?: string;
};

/**
 * Browser default — IndexedDB-backed ledger store via Backseat.
 *
 * @deprecated Moves to @eristack/backseat/modules/hash-chained-ledger/store with the group migration (old path stays until then).
 */
export function createIndexedDbHashChainedLedgerStores(
  options: CreateIndexedDbHashChainedLedgerStoresOptions = {},
): {
  backseatStore: ReturnType<typeof createIndexedDbBackseatStore>;
  ledger: LedgerEntryStore;
} {
  const backseatStore = createIndexedDbBackseatStore({
    dbName: options.dbName,
  });
  return {
    backseatStore,
    ledger: createBackseatLedgerStore({ store: backseatStore }),
  };
}

export { createBackseatLedgerStore } from "../ledger-store.js";
export { HASH_CHAINED_LEDGER_COLLECTIONS } from "../collections.js";
export type { CreateBackseatLedgerStoreOptions } from "../ledger-store.js";
