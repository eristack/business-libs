---
name: idempotency-adapters
description: >
  @eristack/runtime/idempotency adapters: drizzle createIdempotencyTables + createDrizzleIdempotencyStore,
  prisma createPrismaIdempotencyStore (+ schema fragment), express wrapIdempotentHandler({ guard, scopeFromReq }, handler) → replay 200
  / 409 JSON, nest IdempotencyInterceptor + mapIdempotencyError, client
  createIdempotencyClientFetch (one key per submit intent), zod schemas. Use when wiring the
  guard into HTTP and the browser; no header means the handler runs unguarded.
metadata:
  author: eristack
  version: "0.1"
  type: adapter
  library: "@eristack/runtime/idempotency"
sources:
  - packages/service/idempotency/docs/getting-started.md
---

# @eristack/runtime/idempotency adapters

```ts
import type { Request } from "express";
import { wrapIdempotentHandler } from "@eristack/runtime/idempotency/express";

type TenantRequest = Request & { tenantId: string };

app.post(
  "/api/purchase-orders",
  wrapIdempotentHandler(
    {
      guard,
      scopeFromReq: (req) => ({
        tenantId: (req as TenantRequest).tenantId,
        scope: "POST /api/purchase-orders",
      }),
    },
    async (req) => ({ id: (await createPo(req)).id }),
  ),
);
```

```ts
import { UseInterceptors } from "@nestjs/common";
import { IdempotencyInterceptor } from "@eristack/runtime/idempotency/nest";

@UseInterceptors(
  new IdempotencyInterceptor({
    guard,
    scopeFromContext: (ctx) => ({ tenantId, scope: "POST /api/purchase-orders" }),
  }),
)
class PurchaseOrdersController {}
```

```ts
import { createIdempotencyClientFetch } from "@eristack/runtime/idempotency/client";

const idempotentFetch = createIdempotencyClientFetch();
idempotentFetch(url, { method: "POST", body, idempotencyKey });
```

## Checklist

1. `./drizzle`: `createIdempotencyTables(dialect, prefix?)` in `schema.ts`; `createDrizzleIdempotencyStore({ db, tables })`.
2. `./prisma`: sync `schema.sqlite.prisma` or `schema.postgresql.prisma` (`--provider`); definitions in `schema/idempotency.schema.ts` (generated). `createPrismaIdempotencyStore(prisma, { provider? })` writes iso timestamps via `@eristack/prisma` (`toPrismaIsoTimestamp` / `fromPrismaTimestamp`). SQLite shares one file with Drizzle; ids are UUID v7.
3. Express/Nest: pass a scope with `tenantId`; require the header on partner routes (400 if missing) — absent header = unguarded.
4. Client: key lives in form state for one submit; reset after success. Full flow: `@eristack/ai-knowledge#app-wiring`.
5. Guard chain: `@eristack/runtime/rate-limit` → `@eristack/access/api-key` → idempotency → handler.
6. Validate wire input with `idempotencyKeySchema` (1–255 chars) from `./zod`.

## Do not

- Send the response before returning from the handler unless you also want the guard to store `undefined`.
- Let the default scope (`${method} ${baseUrl}${path}`) stand in a multi-tenant app.
- Use the memory store (`./testing`) outside tests.


