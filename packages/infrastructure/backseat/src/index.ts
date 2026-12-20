export { createBackseat } from "./core/create-backseat.js";
export {
  createHandlerContext,
  parseJsonBody,
  queryParam,
  queryParams,
} from "./core/context.js";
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
export { createCrudHandlers, createCrudRouteHandlers } from "./core/handlers/crud.js";
export { BackseatRouter, normalizeApiPath } from "./core/router.js";

export type {
  Backseat,
  BackseatActionContext,
  BackseatActionHandler,
  BackseatChangeEvent,
  BackseatChangeEventType,
  BackseatChangeListener,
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

/** @deprecated Use createBackseat — kept for transitional imports. */
export const BACKSEAT_PACKAGE = "@eristack/backseat" as const;