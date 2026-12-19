import type { BackseatStore } from "@eristack/backseat";
import { createMemoryBackseatStore } from "@eristack/backseat/testing";
import type { FormatStore, SequenceStore } from "../core/types.js";
import { createBackseatFormatStore } from "./format-store.js";
import { createBackseatSequenceStore } from "./sequence-store.js";

/** @deprecated Moves to @eristack/backseat/modules/doc-number with the group migration (old path stays until then). */
export function createBackseatDocNumberStores(options: {
  store?: BackseatStore;
} = {}): {
  backseatStore: BackseatStore;
  formats: FormatStore;
  sequences: SequenceStore;
} {
  const backseatStore = options.store ?? createMemoryBackseatStore();
  return {
    backseatStore,
    formats: createBackseatFormatStore(backseatStore),
    sequences: createBackseatSequenceStore(backseatStore),
  };
}

export {
  registerDocNumberBackseat,
  createBackseatFormatStore,
  createBackseatSequenceStore,
  DOC_NUMBER_COLLECTIONS,
  sequenceDocId,
} from "./register.js";
export {
  seedDocNumberBackseatFormats,
  seedDocNumberMemoryFormats,
} from "./seed-formats.js";
export type { RegisterDocNumberBackseatOptions } from "./register.js";
