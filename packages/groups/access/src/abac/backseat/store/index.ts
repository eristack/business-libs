import { createIndexedDbBackseatStore } from "@eristack/backseat/store";

export type CreateIndexedDbAbacContextOptions = {
  dbName?: string;
};

/**
 * @deprecated Moves to @eristack/backseat/modules/abac/store with the group migration (old path stays until then).
 */
export function createIndexedDbAbacContext(
  options: CreateIndexedDbAbacContextOptions = {},
): {
  backseatStore: ReturnType<typeof createIndexedDbBackseatStore>;
} {
  return {
    backseatStore: createIndexedDbBackseatStore({
      dbName: options.dbName,
    }),
  };
}

export { registerAbacBackseat } from "../register.js";
export type { RegisterAbacBackseatOptions } from "../register.js";
