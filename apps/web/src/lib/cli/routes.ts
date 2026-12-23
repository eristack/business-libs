// Routes, read from the API code the CLI writes.
import type { FileOrigin, FileTree } from "@eristack/cli";

export type GuardKind =
  | "rate-limit"
  | "tenant"
  | "operator"
  | "signature"
  | "sign-in"
  | "api-key"
  | "permission"
  | "idempotency"
  | "abac";

export type Guard = { kind: GuardKind; detail?: string };

export type Route = {
  /** `POST /documents` */
  id: string;
  method: string;
  path: string;
  layer: string;
  guards: Guard[];
  file: string;
  line: number;
  endLine: number;
  /** The package whose router serves it, when the app only mounts it. */
  router: string | null;
};

type PackageRouter = {
  package: string;
  /** Nest modules bring their own path. Express routers get it from `app.use`. */
  base?: string;
  routes: Array<[method: string, path: string, guards?: GuardKind[]]>;
};

const JWT_AUTH_ROUTES: PackageRouter["routes"] = [
  ["POST", "/login"],
  ["POST", "/change-password", ["sign-in"]],
  ["POST", "/refresh"],
  ["POST", "/logout"],
  ["POST", "/logout-all", ["sign-in"]],
  ["GET", "/sessions", ["sign-in"]],
  ["DELETE", "/sessions/:sessionId", ["sign-in"]],
];

/** Routes that package routers add. `scripts/check-cli-page.mjs` compares them with the packages. */
export const PACKAGE_ROUTERS: Record<string, PackageRouter> = {
  createJwtAuthRouter: { package: "@eristack/access/jwt-auth", routes: JWT_AUTH_ROUTES },
  JwtAuthModule: { base: "/auth", package: "@eristack/access/jwt-auth", routes: JWT_AUTH_ROUTES },
  HealthController: {
    base: "/",
    package: "@eristack/runtime/health",
    routes: [
      ["GET", "/health"],
      ["GET", "/ready"],
    ],
  },
  DocNumberModule: {
    base: "/doc-number",
    package: "@eristack/business/doc-number",
    routes: [
      ["GET", "/formats"],
      ["GET", "/formats/active"],
      ["GET", "/formats/:id"],
      ["POST", "/formats"],
      ["PATCH", "/formats/:id"],
      ["POST", "/preview"],
    ],
  },
  createFileManagerRouter: {
    package: "@eristack/files/file-manager",
    routes: [
      ["POST", "/uploads/presign"],
      ["POST", "/uploads/complete"],
      ["GET", "/"],
      ["GET", "/:id/download-url"],
      ["GET", "/:id"],
      ["DELETE", "/:id"],
    ],
  },
  createOAuthConsumerRouter: {
    package: "@eristack/access/oauth",
    routes: [
      ["GET", "/:provider/login"],
      ["GET", "/:provider/callback"],
      ["POST", "/:provider/callback"],
    ],
  },
};

/** Index of the bracket that closes the one at `open`. Skips strings and comments. */
function closing(text: string, open: number): number {
  const pairs: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
  const stack: string[] = [];
  for (let index = open; index < text.length; index += 1) {
    const char = text[index]!;
    if (char === "/" && text[index + 1] === "/") {
      index = text.indexOf("\n", index);
      if (index < 0) return text.length;
    } else if (char === "/" && text[index + 1] === "*") {
      index = text.indexOf("*/", index) + 1;
    } else if (char === '"' || char === "'" || char === "`") {
      index += 1;
      while (index < text.length && text[index] !== char) index += text[index] === "\\" ? 2 : 1;
    } else if (pairs[char]) {
      stack.push(pairs[char]!);
    } else if (char === stack.at(-1)) {
      stack.pop();
      if (stack.length === 0) return index;
    }
  }
  return text.length;
}

const lineOf = (text: string, index: number) => text.slice(0, index).split("\n").length;

function joinPath(base: string, path: string): string {
  const joined = `/${base}/${path}`.replace(/\/{2,}/g, "/");
  return joined.length > 1 ? joined.replace(/\/$/, "") : joined;
}

/** A limiter call, or the middleware Nest apps keep in auth-limit.ts. */
const LIMIT = /[lL]imiter\.check\(|\bcreateAuthLimit\(/;

/** `const requireDocumentsRead = (req, …) => …` → the permission it checks. */
function namedPermissions(text: string): Map<string, string> {
  const names = new Map<string, string>();
  for (const match of text.matchAll(/^ {2}const (\w+) = \(/gm)) {
    const open = match.index + match[0].length - 1;
    const body = text.indexOf("{", closing(text, open));
    const permission = /permission: "([^"]+)"/.exec(text.slice(body, closing(text, body)));
    if (permission) names.set(match[1]!, permission[1]!);
  }
  return names;
}

function guardsOf(code: string, permissions = new Map<string, string>()): Guard[] {
  const guards: Guard[] = [];
  const add = (kind: GuardKind, detail?: string) => {
    if (!guards.some((guard) => guard.kind === kind)) guards.push(detail ? { detail, kind } : { kind });
  };
  if (LIMIT.test(code)) add("rate-limit");
  if (/\brequireOperator\b|OPERATOR_TOKEN/.test(code)) add("operator");
  if (/verifyWebhook|handleWebhook/.test(code)) add("signature");
  if (/\brequireApiKey\b/.test(code)) {
    add("rate-limit");
    add("api-key");
  }
  if (/\brequireAuth\b|JwtAuthGuard/.test(code)) add("sign-in");
  const named = [...permissions].find(([name]) => new RegExp(`\\b${name}\\b`).test(code));
  const permission = named?.[1] ?? /(?:permission: |RequirePermission\()"([^"]+)"/.exec(code)?.[1];
  if (permission) add("permission", permission);
  if (/wrapIdempotentHandler\(|AppIdempotencyInterceptor/.test(code)) add("idempotency");
  if (/authorizeDocumentPatch\(/.test(code)) add("abac");
  return guards;
}

export function parseRoutes(files: FileTree, origins: Record<string, FileOrigin>): Route[] {
  const routes: Route[] = [];
  /** Paths behind a mounted rate limiter: `app.use("/auth", … limiter.check …)`. */
  const limited: string[] = [];
  const add = (
    method: string,
    path: string,
    guards: Guard[],
    file: string,
    line: number,
    endLine: number,
    router: string | null = null,
  ) => {
    routes.push({
      endLine,
      file,
      guards,
      id: `${method} ${path}`,
      layer: layerOfRoute(path, file, origins),
      line,
      method,
      path,
      router,
    });
  };
  const mount = (base: string, name: string, guards: Guard[], file: string, line: number, end: number) => {
    const router = PACKAGE_ROUTERS[name]!;
    for (const [method, path, extra] of router.routes) {
      const all = [...guards, ...(extra ?? []).map((kind) => ({ kind }))];
      add(method, joinPath(base, path), all, file, line, end, router.package);
    }
  };

  for (const [file, text] of Object.entries(files)) {
    if (!/^apps\/api\/src\/.*\.ts$/.test(file)) continue;
    const permissions = namedPermissions(text);

    for (const [name, router] of Object.entries(PACKAGE_ROUTERS)) {
      if (!router.base) continue;
      const at = name.endsWith("Module")
        ? text.search(new RegExp(`\\b${name}\\.register(?:Async)?\\(`))
        : text.search(new RegExp(`controllers: \\[[^\\]]*\\b${name}\\b`));
      if (at < 0) continue;
      const end = name.endsWith("Module") ? closing(text, text.indexOf("(", at)) : at;
      if (/\bcontroller: false\b/.test(text.slice(at, end))) continue;
      mount(router.base, name, [], file, lineOf(text, at), lineOf(text, end));
    }

    for (const match of text.matchAll(/\b(?:app|expressApp)\.(get|post|put|patch|delete|use)\(\s*"([^"]+)"/g)) {
      const open = text.indexOf("(", match.index);
      const end = closing(text, open);
      const code = text.slice(open, end);
      const line = lineOf(text, match.index);
      const endLine = lineOf(text, end);
      const [, verb, path] = match as unknown as [string, string, string];
      if (verb !== "use") {
        add(verb.toUpperCase(), path, guardsOf(code, permissions), file, line, endLine);
        continue;
      }
      const router = Object.keys(PACKAGE_ROUTERS).find((name) => new RegExp(`\\b${name}\\(`).test(code));
      if (router) mount(path, router, guardsOf(code), file, line, endLine);
      else if (LIMIT.test(code)) limited.push(path);
    }

    const controller = /@Controller\((?:"([^"]*)")?\)([\s\S]*?)export class/.exec(text);
    if (!controller) continue;
    const shared = guardsOf(controller[2]!);
    const methods = [...text.matchAll(/^ {2}@(Get|Post|Put|Patch|Delete)\((?:"([^"]*)")?\)/gm)];
    methods.forEach((match, index) => {
      const until = methods[index + 1]?.index ?? text.length;
      const body = text.slice(match.index, until);
      const head = body.slice(0, body.search(/^ {2}(?:async )?\w+\(/m) + 1 || undefined);
      const open = body.indexOf("{", closing(body, body.indexOf("(", head.length - 1)));
      const end = match.index + closing(body, open);
      const guards = [...shared, ...guardsOf(text.slice(match.index, end))];
      add(
        match[1]!.toUpperCase(),
        joinPath(controller[1] ?? "", match[2] ?? ""),
        guards.filter((guard, at) => guards.findIndex((other) => other.kind === guard.kind) === at),
        file,
        lineOf(text, match.index),
        lineOf(text, end),
      );
    });
  }

  const multiTenant = Object.keys(files).some((file) => file.endsWith("packages/db/src/tenancy.ts"));
  for (const route of routes) {
    if (limited.some((base) => route.path.startsWith(`${base}/`)) && !route.guards.some((guard) => guard.kind === "rate-limit")) {
      route.guards.unshift({ kind: "rate-limit" });
    }
    if (multiTenant && !/^\/(health|admin)\b/.test(route.path)) route.guards.unshift({ kind: "tenant" });
  }
  return routes;
}

function layerOfRoute(path: string, file: string, origins: Record<string, FileOrigin>): string {
  if (/^\/documents(\/:id)?$|^\/(document-lines|doc-number)\b/.test(path)) return "module-documents";
  if (/^\/(health|ready|auth)\b/.test(path) && !file.endsWith("magic-link-http.ts")) return "base";
  if (path.startsWith("/admin/tenants")) return "tenancy";
  return origins[file]?.layer ?? "base";
}
