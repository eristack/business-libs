import { createIndexedDbBackseatStore } from "../../../store/index.js";
import type { FormatStore, SequenceStore } from "@eristack/business/doc-number";
import { createBackseatFormatStore } from "../format-store.js";
import { createBackseatSequenceStore } from "../sequence-store.js";

export type CreateIndexedDbDocNumberStoresOptions = {
  dbName?: string;
};

/** @deprecated Moves to @eristack/backseat/modules/doc-number/store with the group migration (old path stays until then). */
export function createIndexedDbDocNumberStores(
  options: CreateIndexedDbDocNumberStoresOptions = {},
): {
  backseatStore: ReturnType<typeof createIndexedDbBackseatStore>;
  formats: FormatStore;
  sequences: SequenceStore;
} {
  const backseatStore = createIndexedDbBackseatStore({
    dbName: options.dbName,
  });
  return {
    backseatStore,
    formats: createBackseatFormatStore(backseatStore),
    sequences: createBackseatSequenceStore(backseatStore),
  };
}

export {
  createBackseatFormatStore,
  createBackseatSequenceStore,
  DOC_NUMBER_COLLECTIONS,
  sequenceDocId,
} from "../register.js";