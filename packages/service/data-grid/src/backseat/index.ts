import type { BackseatStore } from "@eristack/backseat";
import { createMemoryBackseatStore } from "@eristack/backseat/testing";

/**
 * Data-grid has no dedicated store — it parses queries and wraps list loaders.
 *
 * @deprecated Moves to @eristack/backseat/modules/data-grid with the group migration (old path stays until then).
 */
export function createBackseatDataGridContext(options: {
  store?: BackseatStore;
} = {}): {
  backseatStore: BackseatStore;
} {
  return {
    backseatStore: options.store ?? createMemoryBackseatStore(),
  };
}

export {
  registerDataGridBackseat,
  registerDataGridBackseatRoute,
} from "./register.js";
export type {
  RegisterDataGridBackseatOptions,
  RegisterDataGridBackseatRouteOptions,
} from "./register.js";
export { executeBackseatList } from "./execute.js";
export type { ExecuteBackseatListOptions } from "./execute.js";
