import { createCollection } from "@tanstack/db";
import type { Collection, CollectionConfig } from "@tanstack/db";
import type { Backseat, BackseatDocument } from "../core/types.js";

type AnyCollectionConfig = CollectionConfig<BackseatDocument, string | number>;

export type BackseatDbCollectionConfigMap = Record<string, AnyCollectionConfig>;

type InferDoc<T> = T extends CollectionConfig<infer D, any> ? D : never;

type BackseatDbCollections<T extends BackseatDbCollectionConfigMap> = {
  [K in keyof T]: Collection<InferDoc<T[K]>, string | number>;
};

export type CreateBackseatDbResult<T extends BackseatDbCollectionConfigMap> = {
  collections: BackseatDbCollections<T>;
  preloadAll(): Promise<void>;
  cleanup(): void | Promise<void>;
};

export function createBackseatDb<T extends BackseatDbCollectionConfigMap>(
  _backseat: Backseat,
  configs: T,
): CreateBackseatDbResult<T> {
  const entries = Object.entries(configs) as Array<[keyof T, T[keyof T]]>;
  const collections = {} as BackseatDbCollections<T>;
  const instances: Collection<BackseatDocument, string | number>[] = [];

  for (const [name, config] of entries) {
    const collection = createCollection(config);
    collections[name] = collection as unknown as BackseatDbCollections<T>[typeof name];
    instances.push(collection as Collection<BackseatDocument, string | number>);
  }

  return {
    collections,
    async preloadAll() {
      await Promise.all(instances.map((c) => c.preload()));
    },
    cleanup() {
      for (const collection of instances) {
        void collection.cleanup();
      }
    },
  };
}