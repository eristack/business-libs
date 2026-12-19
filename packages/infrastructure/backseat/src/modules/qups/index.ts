import type { BackseatStore } from "../../core/types.js";
import { createMemoryBackseatStore } from "../../testing/index.js";
import type { PricingLineStore, PricingProfileStore } from "@eristack/business/qups";
import {
  createBackseatPricingLineStore,
  createBackseatPricingProfileStore,
} from "./stores.js";

/** @deprecated Moves to @eristack/backseat/modules/qups with the group migration (old path stays until then). */
export function createBackseatQupsStores(options: {
  store?: BackseatStore;
} = {}): {
  backseatStore: BackseatStore;
  profiles: PricingProfileStore;
  lines: PricingLineStore;
} {
  const backseatStore = options.store ?? createMemoryBackseatStore();
  return {
    backseatStore,
    profiles: createBackseatPricingProfileStore(backseatStore),
    lines: createBackseatPricingLineStore(backseatStore),
  };
}

export {
  registerQupsBackseat,
  createBackseatPricingLineStore,
  createBackseatPricingProfileStore,
  QUPS_COLLECTIONS,
} from "./register.js";
export type { RegisterQupsBackseatOptions } from "./register.js";
