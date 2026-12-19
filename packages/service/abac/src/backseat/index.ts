import type { BackseatStore } from "@eristack/backseat";
import { createMemoryBackseatStore } from "@eristack/backseat/testing";

/**
 * ABAC policies are code-registered; Backseat adapter wires HTTP/actions only.
 *
 * @deprecated Moves to @eristack/backseat/modules/abac with the group migration (old path stays until then).
 */
export function createBackseatAbacContext(options: {
  store?: BackseatStore;
} = {}): {
  backseatStore: BackseatStore;
} {
  return {
    backseatStore: options.store ?? createMemoryBackseatStore(),
  };
}

export { registerAbacBackseat } from "./register.js";
export type { RegisterAbacBackseatOptions } from "./register.js";
