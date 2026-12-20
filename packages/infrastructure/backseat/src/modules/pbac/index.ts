import type { BackseatStore } from "../../core/types.js";
import { createMemoryBackseatStore } from "../../testing/index.js";

/**
 * @deprecated Moves to @eristack/backseat/modules/pbac with the group migration (old path stays until then).
 */
export function createBackseatPbacContext(options: {
  store?: BackseatStore;
} = {}): {
  backseatStore: BackseatStore;
} {
  return {
    backseatStore: options.store ?? createMemoryBackseatStore(),
  };
}

export { registerPbacBackseat } from "./register.js";
export type { RegisterPbacBackseatOptions } from "./register.js";
