import { normalizeBasePath, registerRestLikeRoutes } from "@eristack/runtime/store/adapters";
import type { Backseat } from "../../core/types.js";
import { createMemoryStorageDriver } from "@eristack/files/file-manager/testing";
import { createFileManager } from "@eristack/files/file-manager";
import type { FileManager, FileManagerConfig } from "@eristack/files/file-manager";
import { createRestFileManagerActions } from "@eristack/files/file-manager/rest";
import { createBackseatFileRecordStore } from "./file-record-store.js";
import { createFileManagerRestRoutes } from "./file-routes.js";

export type RegisterFileManagerBackseatOptions = {
  basePath?: string;
  fileManager?: FileManager;
  maxPresignBytes?: number;
} & Partial<Pick<FileManagerConfig, "keyPrefix" | "presign">>;

/**
 * @deprecated Moves to @eristack/backseat/modules/file-manager with the group migration (old path stays until then).
 */
export function registerFileManagerBackseat(
  api: Backseat,
  options: RegisterFileManagerBackseatOptions = {},
): FileManager {
  const fileManager =
    options.fileManager ??
    createFileManager({
      driver: createMemoryStorageDriver({ bucket: "backseat" }),
      store: createBackseatFileRecordStore(api.store),
      keyPrefix: options.keyPrefix,
      presign: options.presign,
    });

  const actions = createRestFileManagerActions({
    fileManager,
    maxPresignBytes: options.maxPresignBytes,
  });
  const base = normalizeBasePath(options.basePath ?? "/files");
  registerRestLikeRoutes(api, createFileManagerRestRoutes(base, actions));

  return fileManager;
}

export { createBackseatFileRecordStore } from "./file-record-store.js";
export { FILE_MANAGER_COLLECTIONS } from "./collections.js";
export { createFileManagerRestRoutes } from "./file-routes.js";

