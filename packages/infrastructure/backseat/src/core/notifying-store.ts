import type { BackseatDocument, BackseatStore } from "./types.js";
import type { BackseatChangeEmitter, BackseatChangeEvent } from "./change-events.js";
import type { TransactionalStore } from "@eristack/runtime/store";

function readDocId(doc: BackseatDocument): string {
  return String(doc.id ?? "");
}

function wrapTransactionalStore(
  tx: TransactionalStore,
  pending: BackseatChangeEvent[],
): TransactionalStore {
  return {
    async get(c, id) {
      return tx.get(c, id);
    },
    async create(c, doc) {
      const stored = await tx.create(c, doc);
      pending.push({ collection: c, type: "insert", id: readDocId(stored) });
      return stored;
    },
    async update(c, id, patch) {
      const stored = await tx.update(c, id, patch);
      pending.push({ collection: c, type: "update", id: String(id) });
      return stored;
    },
    async set(c, doc) {
      const id = readDocId(doc);
      const before = await tx.get(c, id);
      const stored = await tx.set(c, doc);
      pending.push({
        collection: c,
        type: before ? "update" : "insert",
        id,
      });
      return stored;
    },
    async delete(c, id) {
      await tx.delete(c, id);
      pending.push({ collection: c, type: "delete", id: String(id) });
    },
  };
}

/** Decorates a BackseatStore port to emit change events for every mutation path. */
export function createNotifyingBackseatStore(
  inner: BackseatStore,
  emit: BackseatChangeEmitter,
): BackseatStore {
  return {
    list: (collection, filter) => inner.list(collection, filter),
    get: (collection, id) => inner.get(collection, id),

    async create(collection, doc) {
      const stored = await inner.create(collection, doc);
      emit({ collection, type: "insert", id: readDocId(stored) });
      return stored;
    },

    async update(collection, id, patch) {
      const stored = await inner.update(collection, id, patch);
      emit({ collection, type: "update", id: String(id) });
      return stored;
    },

    async delete(collection, id) {
      await inner.delete(collection, id);
      emit({ collection, type: "delete", id: String(id) });
    },

    listCollections: () => inner.listCollections(),
    exportSnapshot: () => inner.exportSnapshot(),

    async importSnapshot(snapshot) {
      await inner.importSnapshot(snapshot);
      for (const collection of Object.keys(snapshot)) {
        emit({ collection, type: "seed" });
      }
    },

    async clear() {
      const collections = await inner.listCollections();
      await inner.clear();
      for (const collection of collections) {
        emit({ collection, type: "reset" });
      }
    },

    async atomic(work) {
      const pending: BackseatChangeEvent[] = [];
      const result = await inner.atomic(async (tx) =>
        work(wrapTransactionalStore(tx, pending)),
      );
      for (const event of pending) {
        emit(event);
      }
      return result;
    },
  };
}