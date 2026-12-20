import type { BackseatStore } from "../../core/types.js";
import { createMemoryBackseatStore } from "../../testing/index.js";
import type { LedgerEntryStore } from "@eristack/business/hash-chained-ledger";
import { createBackseatLedgerStore } from "./ledger-store.js";

/**
 * @deprecated Moves to @eristack/backseat/modules/hash-chained-ledger with the group migration (old path stays until then).
 */
export function createBackseatHashChainedLedgerStores(options: {
  store?: BackseatStore;
} = {}): {
  backseatStore: BackseatStore;
  ledger: LedgerEntryStore;
} {
  const backseatStore = options.store ?? createMemoryBackseatStore();
  return {
    backseatStore,
    ledger: createBackseatLedgerStore({ store: backseatStore }),
  };
}

export {
  registerHashChainedLedgerBackseat,
  createBackseatLedgerStore,
  HASH_CHAINED_LEDGER_COLLECTIONS,
} from "./register.js";
export type { RegisterHashChainedLedgerBackseatOptions } from "./register.js";
export type { CreateBackseatLedgerStoreOptions } from "./ledger-store.js";
