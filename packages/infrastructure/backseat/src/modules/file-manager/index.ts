import type { BackseatStore } from "../../core/types.js";
import { createMemoryBackseatStore } from "../../testing/index.js";
import { createMemoryStorageDriver } from "@eristack/files/file-manager/testing";
import { createFileManager } from "@eristack/files/file-manager";
import type { FileManager, StorageDriver } from "@eristack/files/file-manager";
import { createBackseatFileRecordStore } from "./file-record-store.js";

/**
 * @deprecated Moves to @eristack/backseat/modules/file-manager with the group migration (old path stays until then).
 */
export function createBackseatFileManagerStores(options: {
  store?: BackseatStore;
  driver?: StorageDriver;
} = {}): {
  backseatStore: BackseatStore;
  fileManager: FileManager;
  driver: StorageDriver;
} {
  const backseatStore = options.store ?? createMemoryBackseatStore();
  const driver = options.driver ?? createMemoryStorageDriver({ bucket: "backseat" });
  const fileManager = createFileManager({
    driver,
    store: createBackseatFileRecordStore(backseatStore),
  });
  return { backseatStore, fileManager, driver };
}

export {
  registerFileManagerBackseat,
  createBackseatFileRecordStore,
  FILE_MANAGER_COLLECTIONS,
  createFileManagerRestRoutes,
} from "./register.js";
export type { RegisterFileManagerBackseatOptions } from "./register.js";
