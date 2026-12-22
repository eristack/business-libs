import type { Backseat } from "@eristack/backseat";
import { isBackseatApiPath } from "./paths.js";

let runtimePromise: Promise<Backseat> | null = null;

async function backseatApi(): Promise<Backseat> {
  if (!runtimePromise) {
    runtimePromise = import("./engine.js").then(async (mod) => {
      const runtime = await mod.createBackseatRuntime("indexeddb");
      return runtime.api;
    });
  }
  return runtimePromise;
}

function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  return input.url;
}

async function requestBody(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<BodyInit | undefined> {
  if (init?.body !== undefined) return init.body ?? undefined;
  if (typeof Request !== "undefined" && input instanceof Request) {
    const text = await input.clone().text();
    return text.length > 0 ? text : undefined;
  }
  return undefined;
}

function requestHeaders(
  input: RequestInfo | URL,
  init?: RequestInit,
): Headers {
  const headers = new Headers(
    typeof Request !== "undefined" && input instanceof Request
      ? input.headers
      : undefined,
  );
  if (init?.headers) {
    new Headers(init.headers).forEach((value, key) => headers.set(key, value));
  }
  return headers;
}

/** Route the existing fetch client to Backseat. Flip VITE_DATA_SOURCE=api to skip this. */
export function installBackseatFetch(): void {
  const nativeFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(requestUrl(input), window.location.origin);
    if (url.origin === window.location.origin && isBackseatApiPath(url.pathname)) {
      const api = await backseatApi();
      const method =
        init?.method ??
        (typeof Request !== "undefined" && input instanceof Request
          ? input.method
          : "GET");
      return api.fetch(`${url.pathname}${url.search}`, {
        method,
        headers: requestHeaders(input, init),
        body: await requestBody(input, init),
      });
    }
    return nativeFetch(input, init);
  };
}

export async function ensureBackseatReady(): Promise<Backseat> {
  return backseatApi();
}
