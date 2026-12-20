"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { CreateBackseatDbResult, BackseatDbCollectionConfigMap } from "../create-backseat-db.js";

const BackseatDbContext = createContext<CreateBackseatDbResult<
  BackseatDbCollectionConfigMap
> | null>(null);

export type BackseatDbProviderProps<T extends BackseatDbCollectionConfigMap> = {
  db: CreateBackseatDbResult<T>;
  children: ReactNode;
};

export function BackseatDbProvider<T extends BackseatDbCollectionConfigMap>({
  db,
  children,
}: BackseatDbProviderProps<T>) {
  return (
    <BackseatDbContext.Provider
      value={db as CreateBackseatDbResult<BackseatDbCollectionConfigMap>}
    >
      {children}
    </BackseatDbContext.Provider>
  );
}

export function useBackseatDb<
  T extends BackseatDbCollectionConfigMap = BackseatDbCollectionConfigMap,
>(): CreateBackseatDbResult<T> {
  const value = useContext(BackseatDbContext);
  if (!value) {
    throw new Error("useBackseatDb must be used within BackseatDbProvider");
  }
  return value as CreateBackseatDbResult<T>;
}

export function useBackseatCollection<
  T extends BackseatDbCollectionConfigMap,
  K extends keyof T & string,
>(name: K): CreateBackseatDbResult<T>["collections"][K] {
  const { collections } = useBackseatDb<T>();
  const collection = collections[name];
  if (!collection) {
    throw new Error(`Backseat DB collection not found: ${String(name)}`);
  }
  return collection;
}