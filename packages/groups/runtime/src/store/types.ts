export type BackseatDocument = Record<string, unknown> & { id?: string };

export type BackseatSnapshot = Record<string, BackseatDocument[]>;

export type BackseatCollectionFilter = {
  where?: Record<string, unknown>;
  sort?: string;
  order?: "asc" | "desc";
  offset?: number;
  limit?: number;
};

export type TransactionalStore = {
  get(collection: string, id: string): Promise<BackseatDocument | null>;
  create(collection: string, doc: BackseatDocument): Promise<BackseatDocument>;
  update(
    collection: string,
    id: string,
    patch: BackseatDocument,
  ): Promise<BackseatDocument>;
  set(collection: string, doc: BackseatDocument): Promise<BackseatDocument>;
  delete(collection: string, id: string): Promise<void>;
};

export type BackseatStore = {
  list(collection: string, filter?: BackseatCollectionFilter): Promise<BackseatDocument[]>;
  get(collection: string, id: string): Promise<BackseatDocument | null>;
  create(collection: string, doc: BackseatDocument): Promise<BackseatDocument>;
  update(
    collection: string,
    id: string,
    patch: BackseatDocument,
  ): Promise<BackseatDocument>;
  delete(collection: string, id: string): Promise<void>;
  atomic<T>(work: (tx: TransactionalStore) => Promise<T>): Promise<T>;
  listCollections(): Promise<string[]>;
  exportSnapshot(): Promise<BackseatSnapshot>;
  importSnapshot(snapshot: BackseatSnapshot): Promise<void>;
  clear(): Promise<void>;
};

export type BackseatErrorBody = {
  error: { code: string; message: string; details?: Record<string, unknown> };
};

export type BackseatCollectionOptions = {
  path?: string;
  idField?: string;
};