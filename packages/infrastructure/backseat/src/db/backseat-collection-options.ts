import type {
  CollectionConfig,
  DeleteMutationFn,
  InsertMutationFn,
  SyncMode,
  UpdateMutationFn,
} from "@tanstack/db";
import type { Backseat, BackseatDocument } from "../core/types.js";
import { writeFullListSync } from "./sync-full-collection.js";

export type BackseatCollectionOptionsConfig<T extends BackseatDocument = BackseatDocument> =
  {
    backseat: Backseat;
    collection: string;
    getKey?: (item: T) => string | number;
    syncMode?: SyncMode;
  };

function requireHandlers(backseat: Backseat, collection: string) {
  const handlers = backseat.handlers[collection];
  if (!handlers) {
    throw new Error(`Backseat collection not registered: ${collection}`);
  }
  return handlers;
}

export function backseatCollectionOptions<T extends BackseatDocument = BackseatDocument>(
  config: BackseatCollectionOptionsConfig<T>,
): CollectionConfig<T, string | number> {
  const handlers = requireHandlers(config.backseat, config.collection);
  const idField = config.backseat.idFieldForCollection(config.collection);
  const getKey =
    config.getKey ?? ((item: T) => String((item as BackseatDocument)[idField] ?? item.id));

  const onInsert: InsertMutationFn<T> = async ({ transaction }) => {
    for (const mut of transaction.mutations) {
      await handlers.create(mut.modified as BackseatDocument);
    }
  };

  const onUpdate: UpdateMutationFn<T> = async ({ transaction }) => {
    for (const mut of transaction.mutations) {
      await handlers.patch(String(mut.key), {
        ...mut.changes,
        [idField]: mut.key,
      } as BackseatDocument);
    }
  };

  const onDelete: DeleteMutationFn<T> = async ({ transaction }) => {
    for (const mut of transaction.mutations) {
      await handlers.delete(String(mut.key));
    }
  };

  return {
    id: `backseat:${config.collection}`,
    getKey,
    syncMode: config.syncMode ?? "eager",
    sync: {
      rowUpdateMode: "full",
      sync: ({ begin, write, commit, markReady, fail }) => {
        let ready = false;
        let disposed = false;

        const applyList = async () => {
          if (disposed) return;
          try {
            await writeFullListSync<T>(handlers as import("../core/types.js").CrudHandlers<T>, {
              begin,
              write,
              commit,
            });
          } catch (error) {
            if (!ready) {
              fail(error);
            }
          }
        };

        void applyList().then(() => {
          if (disposed || ready) return;
          ready = true;
          markReady();
        });

        const unsubscribe = config.backseat.subscribe((event) => {
          if (event.collection !== config.collection) return;
          void applyList();
        });

        return () => {
          disposed = true;
          unsubscribe();
        };
      },
    },
    onInsert,
    onUpdate,
    onDelete,
  };
}