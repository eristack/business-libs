import type { BackseatStore } from "../../core/types.js";
import { createMemoryBackseatStore } from "../../testing/index.js";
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
