export { createBackseat } from "./core/create-backseat.js";
export {
  createHandlerContext,
  parseJsonBody,
  queryParam,
  queryParams,
} from "./core/context.js";
/** @deprecated Import from `@eristack/runtime/store`. */
export {
  BackseatConflictError,
  BackseatError,
  BackseatNotFoundError,
  BackseatValidationError,
  BackseatVersionConflictError,
  toBackseatErrorResponse,
} from "@eristack/runtime/store";
/** @deprecated Import from `@eristack/runtime/store`. */
export {
  BackseatErrorCodes,
  jsonError,
  versionConflict,
} from "@eristack/runtime/store";
/** @deprecated Import from `@eristack/runtime/store`. */
export type { JsonErrorBody, JsonErrorInput } from "@eristack/runtime/store";
export {
  buildRoutesSnapshot,
  diffRoutesSnapshots,
  formatRoutesSnapshot,
  joinApiPath,
  listRoutesMeta,
} from "./core/routes-meta.js";
export type {
  RegisteredActionMeta,
  RegisteredRouteMeta,
  RouteDiffEntry,
  RouteDiffKind,
  RoutesSnapshot,
} from "./core/routes-meta.js";
/** @deprecated Import from `@eristack/runtime/store`. */
export { applyCollectionFilter, parseListFilter } from "@eristack/runtime/store";
export { createCrudHandlers, createCrudRouteHandlers } from "./core/handlers/crud.js";
export { BackseatRouter, normalizeApiPath } from "./core/router.js";

export type {
  Backseat,
  BackseatActionContext,
  BackseatActionHandler,
  BackseatHandler,
  BackseatHandlerContext,
  BackseatRequest,
  BackseatResponse,
  BackseatSeedSource,
  CreateBackseatOptions,
  CrudHandlers,
  HttpMethod,
  RouteDefinition,
} from "./core/types.js";

/** @deprecated Import from `@eristack/runtime/store`. */
export type {
  BackseatCollectionFilter,
  BackseatCollectionOptions,
  BackseatDocument,
  BackseatErrorBody,
  BackseatSnapshot,
  BackseatStore,
  TransactionalStore,
} from "@eristack/runtime/store";

/** @deprecated Import from `@eristack/runtime/store`. */
export {
  asCollectionDocumentStore,
  type CollectionDocumentStore,
  type DocumentStore,
  type DocumentTransactionalStore,
} from "@eristack/runtime/store";

/** @deprecated Use createBackseat — kept for transitional imports. */
export const BACKSEAT_PACKAGE = "@eristack/backseat" as const;