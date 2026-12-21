import type { BackseatDocument, CrudHandlers } from "../core/types.js";
import type { ChangeMessage } from "@tanstack/db";

type SyncWriteApi<T extends object> = {
  begin: (options?: { snapshot?: boolean }) => void;
  commit: () => unknown;
  write: (message: Omit<ChangeMessage<T, string | number>, "key">) => void;
};

/** Replace the synced snapshot from `handlers.list()` (authoritative Backseat read). */
export async function writeFullListSync<T extends BackseatDocument>(
  handlers: CrudHandlers<T>,
  sync: SyncWriteApi<T>,
): Promise<void> {
  const rows = await handlers.list();
  sync.begin({ snapshot: true });
  for (const row of rows) {
    sync.write({ type: "insert", value: row });
  }
  sync.commit();
}