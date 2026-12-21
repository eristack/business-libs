import type { RegisteredRouteMeta, RoutesSnapshot } from "./routes-meta.js";
import type {
  BackseatCollectionFilter,
  BackseatCollectionOptions,
  BackseatDocument,
  BackseatSnapshot,
  BackseatStore,
} from "@eristack/runtime/store";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type { RegisteredRouteMeta, RoutesSnapshot } from "./routes-meta.js";

export type {
  BackseatCollectionFilter,
  BackseatCollectionOptions,
  BackseatDocument,
  BackseatErrorBody,
  BackseatSnapshot,
  BackseatStore,
  TransactionalStore,
} from "@eristack/runtime/store";

export type BackseatRequest = {
  method: HttpMethod;
  path: string;
  headers?: Record<string, string>;
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
};

export type BackseatResponse<T = unknown> = {
  status: number;
  body: T;
  headers?: Record<string, string>;
};

export type { BackseatHandlerContext } from "./context.js";

export type BackseatHandler = (
  ctx: import("./context.js").BackseatHandlerContext,
) => Promise<BackseatResponse>;

export type RouteDefinition = {
  method: HttpMethod;
  path: string;
  handler: BackseatHandler;
  collection?: string;
  name?: string;
};

export type BackseatActionContext<TInput = unknown> = {
  input: TInput;
  store: BackseatStore;
  backseat: Backseat;
};

export type BackseatActionHandler<TInput = unknown, TOutput = unknown> = (
  ctx: BackseatActionContext<TInput>,
) => Promise<TOutput>;

export type CrudHandlers<T extends BackseatDocument = BackseatDocument> = {
  list: (filter?: BackseatCollectionFilter) => Promise<T[]>;
  get: (id: string) => Promise<T>;
  create: (body: BackseatDocument) => Promise<T>;
  patch: (id: string, body: BackseatDocument) => Promise<T>;
  replace: (id: string, body: BackseatDocument) => Promise<T>;
  delete: (id: string) => Promise<void>;
};

export type BackseatSeedSource =
  | BackseatSnapshot
  | (() => BackseatSnapshot | Promise<BackseatSnapshot>);

export type CreateBackseatOptions = {
  store: BackseatStore;
  baseUrl?: string;
  collections?: Record<string, BackseatCollectionOptions | undefined>;
  seed?: BackseatSeedSource;
  idFactory?: () => string;
};

export type {
  BackseatChangeEvent,
  BackseatChangeEventType,
  BackseatChangeListener,
} from "./change-events.js";

export type Backseat = {
  store: BackseatStore;
  baseUrl: string;
  /** Primary key field for a registered CRUD collection (defaults to `id`). */
  idFieldForCollection(collection: string): string;
  subscribe(listener: import("./change-events.js").BackseatChangeListener): () => void;
  registerCollection(
    name: string,
    options?: BackseatCollectionOptions,
  ): CrudHandlers;
  registerRoute(route: RouteDefinition): void;
  registerAction<TInput = unknown, TOutput = unknown>(
    name: string,
    handler: BackseatActionHandler<TInput, TOutput>,
  ): void;
  invoke<TInput = unknown, TOutput = unknown>(
    name: string,
    input: TInput,
  ): Promise<TOutput>;
  actions: Record<string, BackseatActionHandler>;
  handle(req: BackseatRequest): Promise<BackseatResponse>;
  fetch(input: string, init?: RequestInit): Promise<Response>;
  handlers: Record<string, CrudHandlers>;
  routes(): RouteDefinition[];
  listRoutes(): RegisteredRouteMeta[];
  routesSnapshot(): RoutesSnapshot;
  seed(snapshot: BackseatSnapshot): Promise<void>;
  reseed(): Promise<void>;
  snapshot(): Promise<BackseatSnapshot>;
  reset(): Promise<void>;
};