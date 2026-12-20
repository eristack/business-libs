import {
  runInTransaction,
  type PrismaClientLike,
  type PrismaTransactionClient,
} from "@eristack/prisma";
import { applyCollectionFilter } from "../filter.js";
import {
  cloneCollectionMap,
  docsFromCollectionMap,
  runAtomicTransaction,
  type CollectionMap,
} from "../atomic.js";
import {
  BackseatConflictError,
  BackseatNotFoundError,
} from "../errors.js";
import type {
  BackseatDocument,
  BackseatSnapshot,
  BackseatStore,
} from "../types.js";

export type EristackBackseatDocumentRow = {
  collection: string;
  docId: string;
  payload: string;
};

export type EristackBackseatDocumentDelegate = {
  findMany(args: {
    where?: { collection?: string };
  }): Promise<EristackBackseatDocumentRow[]>;
  findFirst(args: {
    where: { collection: string; docId: string };
  }): Promise<EristackBackseatDocumentRow | null>;
  create(args: {
    data: { collection: string; docId: string; payload: string };
  }): Promise<EristackBackseatDocumentRow>;
  update(args: {
    where: { collection_docId: { collection: string; docId: string } };
    data: { payload: string };
  }): Promise<EristackBackseatDocumentRow>;
  delete(args: {
    where: { collection_docId: { collection: string; docId: string } };
  }): Promise<unknown>;
  deleteMany(args: {
    where?: { collection?: string };
  }): Promise<{ count: number }>;
  createMany(args: {
    data: { collection: string; docId: string; payload: string }[];
  }): Promise<{ count: number }>;
};

export type BackseatPrismaClient = PrismaClientLike & {
  eristackBackseatDocument: EristackBackseatDocumentDelegate;
};

function parsePayload(raw: string): BackseatDocument {
  const doc = JSON.parse(raw) as BackseatDocument;
  const id = String(doc.id ?? "");
  return id ? { ...doc, id } : doc;
}

function requireId(doc: BackseatDocument): string {
  const id = String(doc.id ?? "");
  if (!id) {
    throw new BackseatConflictError("Document id is required");
  }
  return id;
}

async function replaceCollectionRows(
  client: BackseatPrismaClient,
  collection: string,
  map: CollectionMap,
): Promise<void> {
  const t = client.eristackBackseatDocument;
  await t.deleteMany({ where: { collection } });
  const docs = docsFromCollectionMap(map);
  if (docs.length === 0) return;
  await t.createMany({
    data: docs.map((doc) => ({
      collection,
      docId: String(doc.id),
      payload: JSON.stringify(doc),
    })),
  });
}

export function createPrismaBackseatStore(
  prisma: BackseatPrismaClient,
): BackseatStore {
  const t = prisma.eristackBackseatDocument;

  async function loadCollectionMap(collection: string): Promise<CollectionMap> {
    const rows = await t.findMany({ where: { collection } });
    const map: CollectionMap = new Map();
    for (const row of rows) {
      const doc = parsePayload(row.payload);
      const id = String(doc.id ?? "");
      if (id) map.set(id, doc);
    }
    return map;
  }

  async function commitAtomic(
    staging: Map<string, CollectionMap>,
    dirty: Set<string>,
  ): Promise<void> {
    await runInTransaction(prisma, async (tx: PrismaTransactionClient) => {
      const client = tx as BackseatPrismaClient;
      for (const name of dirty) {
        const map = staging.get(name);
        if (!map) continue;
        await replaceCollectionRows(client, name, map);
      }
    });
  }

  return {
    async list(collection, filter) {
      const map = await loadCollectionMap(collection);
      const docs = [...map.values()];
      return applyCollectionFilter(docs, filter);
    },

    async get(collection, id) {
      const map = await loadCollectionMap(collection);
      return map.get(id) ?? null;
    },

    async create(collection, doc) {
      const id = requireId(doc);
      const existing = await this.get(collection, id);
      if (existing) {
        throw new BackseatConflictError(`Document already exists: ${id}`);
      }
      const stored = { ...doc, id };
      await t.create({
        data: {
          collection,
          docId: id,
          payload: JSON.stringify(stored),
        },
      });
      return stored;
    },

    async update(collection, id, patch) {
      const existing = await this.get(collection, id);
      if (!existing) {
        throw new BackseatNotFoundError(`${collection}/${id} not found`);
      }
      const next = { ...existing, ...patch, id };
      await t.update({
        where: { collection_docId: { collection, docId: id } },
        data: { payload: JSON.stringify(next) },
      });
      return next;
    },

    async delete(collection, id) {
      const existing = await this.get(collection, id);
      if (!existing) {
        throw new BackseatNotFoundError(`${collection}/${id} not found`);
      }
      await t.delete({
        where: { collection_docId: { collection, docId: id } },
      });
    },

    async listCollections() {
      const rows = await t.findMany({});
      return [...new Set(rows.map((r) => r.collection))].sort();
    },

    async exportSnapshot() {
      const names = await this.listCollections();
      const snapshot: BackseatSnapshot = {};
      for (const name of names) {
        snapshot[name] = await this.list(name);
      }
      return snapshot;
    },

    async importSnapshot(snapshot) {
      await this.clear();
      for (const [name, docs] of Object.entries(snapshot)) {
        if (docs.length === 0) continue;
        await t.createMany({
          data: docs.map((doc) => {
            const docId = requireId(doc);
            return {
              collection: name,
              docId,
              payload: JSON.stringify({ ...doc, id: docId }),
            };
          }),
        });
      }
    },

    async clear() {
      await t.deleteMany({});
    },

    async atomic(work) {
      return runAtomicTransaction(
        async (collection) => cloneCollectionMap(await loadCollectionMap(collection)),
        commitAtomic,
        work,
      );
    },
  };
}