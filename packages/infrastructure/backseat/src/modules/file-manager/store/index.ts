import { createIndexedDbBackseatStore } from "../../../store/index.js";
import { createMemoryStorageDriver } from "@eristack/files/file-manager/testing";
import { createFileManager } from "@eristack/files/file-manager";
import type { FileManager, StorageDriver } from "@eristack/files/file-manager";
import { createBackseatFileRecordStore } from "../file-record-store.js";

export type CreateIndexedDbFileManagerStoresOptions = {
  dbName?: string;
  driver?: StorageDriver;
};

/**
 * Browser default — IndexedDB metadata + in-memory blob bytes (Horizon A).
 *
 * @deprecated Moves to @eristack/backseat/modules/file-manager/store with the group migration (old path stays until then).
 */
export function createIndexedDbFileManagerStores(
  options: CreateIndexedDbFileManagerStoresOptions = {},
): {
  backseatStore: ReturnType<typeof createIndexedDbBackseatStore>;
  fileManager: FileManager;
  driver: StorageDriver;
} {
  const backseatStore = createIndexedDbBackseatStore({
    dbName: options.dbName,
  });
  const driver = options.driver ?? createMemoryStorageDriver({ bucket: "backseat" });
  const fileManager = createFileManager({
    driver,
    store: createBackseatFileRecordStore(backseatStore),
  });
  return { backseatStore, fileManager, driver };
}

export { createBackseatFileRecordStore } from "../file-record-store.js";
export { FILE_MANAGER_COLLECTIONS } from "../collections.js";
