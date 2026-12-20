export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type BackseatEngineResponse<T = unknown> = {
  status: number;
  body: T;
  headers?: Record<string, string>;
};

/** Loose handler context accepted by headless REST bridges (Backseat `createHandlerContext` satisfies this). */
export type BackseatHandlerContext = {
  req: {
    method?: string;
    headers?: Record<string, string>;
    body?: unknown;
    query?: Record<string, string | string[] | undefined>;
  };
  params?: Record<string, string | undefined>;
};

/** Minimal `registerRoute` surface — implemented by the Backseat dev engine. */
export type BackseatRouteRegistrar = {
  registerRoute(route: {
    method: HttpMethod;
    path: string;
    name?: string;
    handler: (
      ctx: BackseatHandlerContext,
    ) => unknown | Promise<unknown>;
  }): void;
};