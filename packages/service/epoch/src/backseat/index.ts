import type { BackseatStore } from "@eristack/backseat";
import { createMemoryBackseatStore } from "@eristack/backseat/testing";
import { createBackseatEpochStore } from "./epoch-store.js";

/**
 * @deprecated Moves to @eristack/backseat/modules/epoch with the group migration (old path stays until then).
 */
export function createBackseatEpochStores(options: {
  store?: BackseatStore;
} = {}): {
  backseatStore: BackseatStore;
  epochStore: ReturnType<typeof createBackseatEpochStore>;
} {
  const backseatStore = options.store ?? createMemoryBackseatStore();
  const epochStore = createBackseatEpochStore(backseatStore);
  return { backseatStore, epochStore };
}

export {
  registerEpochBackseat,
  createBackseatEpochStore,
  EPOCH_COLLECTIONS,
  counterDocId,
} from "./register.js";
export type { RegisterEpochBackseatOptions } from "./register.js";
