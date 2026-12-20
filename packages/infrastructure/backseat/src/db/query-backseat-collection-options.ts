import { queryCollectionOptions } from "@tanstack/query-db-collection";
import type { QueryClient, QueryKey } from "@tanstack/react-query";
import type { SyncMode } from "@tanstack/db";
import type { Backseat, BackseatDocument } from "../core/types.js";

export type QueryBackseatCollectionOptionsConfig<
  T extends BackseatDocument = BackseatDocument,
> = {
  backseat: Backseat;
  collection: string;
  queryClient: QueryClient;
  queryKey?: QueryKey;
  getKey?: (item: T) => string | number;
  syncMode?: SyncMode;
  /** Registers invalidation on engine change events — returned for `createBackseatDb` cleanup. */
  onEngineSubscribe?: (unsubscribe: () => void) => void;
};

function requireHandlers(backseat: Backseat, collection: string) {
  const handlers = backseat.handlers[collection];
  if (!handlers) {
    throw new Error(`Backseat collection not registered: ${collection}`);
  }
  return handlers;
}

export function queryBackseatCollectionOptions<
  T extends BackseatDocument = BackseatDocument,
>(config: QueryBackseatCollectionOptionsConfig<T>) {
  const handlers = requireHandlers(config.backseat, config.collection);
  const idField = config.backseat.idFieldForCollection(config.collection);
  const queryKey = config.queryKey ?? ["backseat", config.collection, "list"];
  const getKey =
    config.getKey ?? ((item: T) => String((item as BackseatDocument)[idField] ?? item.id));

  const unsubEngine = config.backseat.subscribe((event) => {
    if (event.collection !== config.collection) return;
    void config.queryClient.invalidateQueries({ queryKey });
  });
  config.onEngineSubscribe?.(unsubEngine);

  return queryCollectionOptions<T, string | number>({
    queryKey,
    queryFn: () => handlers.list() as Promise<T[]>,
    queryClient: config.queryClient,
    getKey,
    syncMode: config.syncMode ?? "eager",
    onInsert: async ({ transaction }) => {
      for (const mut of transaction.mutations) {
        await handlers.create(mut.modified as BackseatDocument);
      }
    },
    onUpdate: async ({ transaction }) => {
      for (const mut of transaction.mutations) {
        await handlers.patch(String(mut.key), {
          ...mut.changes,
          [idField]: mut.key,
        } as BackseatDocument);
      }
    },
    onDelete: async ({ transaction }) => {
      for (const mut of transaction.mutations) {
        await handlers.delete(String(mut.key));
      }
    },
  });
}