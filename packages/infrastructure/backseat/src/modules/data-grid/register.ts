import { registerRestLikeRoutes, toRestLikeRequest } from "@eristack/runtime/store/adapters";
import type { Backseat } from "../../core/types.js";
import {
  createDataGridListAction,
  type RestRequest,
} from "@eristack/runtime/data-grid/rest";
import type { DataGridQuery, DataGridResult, DataGridSchema } from "@eristack/runtime/data-grid";

function toDataGridRestRequest(
  req: ReturnType<typeof toRestLikeRequest>,
): RestRequest {
  return {
    ...req,
    headers: {
      get: (name) => req.headers.get(name) ?? null,
    },
  };
}

export type RegisterDataGridBackseatRouteOptions<T> = {
  path: string;
  name?: string;
  schema: DataGridSchema;
  load: (query: DataGridQuery, req: RestRequest) => Promise<DataGridResult<T>>;
};

/**
 * Register a data-grid list route on Backseat (parse query → load → grid body).
 *
 * @deprecated Moves to @eristack/backseat/modules/data-grid with the group migration (old path stays until then).
 */
export function registerDataGridBackseatRoute<T>(
  api: Backseat,
  options: RegisterDataGridBackseatRouteOptions<T>,
): void {
  const action = createDataGridListAction({
    schema: options.schema,
    load: options.load,
  });

  registerRestLikeRoutes(api, [
    {
      method: "GET",
      path: options.path,
      name: options.name ?? "data-grid.list",
      handler: (req) => action(toDataGridRestRequest(req)),
    },
  ]);
}

export type RegisterDataGridBackseatOptions = {
  routes?: RegisterDataGridBackseatRouteOptions<unknown>[];
};

/**
 * Register one or more data-grid list routes.
 *
 * @deprecated Moves to @eristack/backseat/modules/data-grid with the group migration (old path stays until then).
 */
export function registerDataGridBackseat(
  api: Backseat,
  options: RegisterDataGridBackseatOptions,
): void {
  for (const route of options.routes ?? []) {
    registerDataGridBackseatRoute(api, route);
  }
}

