import { createIndexedDbBackseatStore } from "@eristack/backseat/store";

export type CreateIndexedDbPbacContextOptions = {
  dbName?: string;
};

/**
 * @deprecated Moves to @eristack/backseat/modules/pbac/store with the group migration (old path stays until then).
 */
export function createIndexedDbPbacContext(
  options: CreateIndexedDbPbacContextOptions = {},
): {
  backseatStore: ReturnType<typeof createIndexedDbBackseatStore>;
} {
  return {
    backseatStore: createIndexedDbBackseatStore({
      dbName: options.dbName,
    }),
  };
}

export { registerPbacBackseat } from "../register.js";
export type { RegisterPbacBackseatOptions } from "../register.js";
