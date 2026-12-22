---
title: App wiring
description: Composition root for Express, Nest, and React apps — one DB, package stores, auth, data-grid lists, idempotent creates.
---

# App wiring (composition root)

How an app wires `@eristack/*` packages end to end: **one DB handle → package stores → package cores → HTTP shells → React client**. Express, Nest, and React variants below are complete; copy them, then add domain routes. Policy behind the layers: `#architecture-recommend`. DB boot details: `#drizzle-app-database`. Duplicate-POST theory: `#idempotency-and-outbox`.

## The four rules

1. **The app opens the database once** (`openDrizzle`) and owns migrations. Packages never open connections.
2. **Package tables live in the app schema file** via factories (`createCredentialsTable`, `createIdempotencyTables`, …), next to app tables, so one `drizzle-kit generate` covers both.
3. **Inject in order:** `db` → `createDrizzle*Store({ db, table(s) })` → `create*({ store })` → router/module/guard. Nothing is a singleton import.
4. **The app owns users and domain rows.** Library rows (credentials, refresh tokens, idempotency keys) are children keyed by app ids (`subject = users.id`).

## Schema (`src/db/schema.ts`)

```ts
import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { entityIdColumn } from "@eristack/primitives/entity-id/drizzle";
import { createCredentialsTable, createRefreshTokenTable } from "@eristack/access/jwt-auth/drizzle";
import { createIdempotencyTables } from "@eristack/runtime/idempotency/drizzle";

export const users = sqliteTable("users", {
  id: entityIdColumn("sqlite", "id").primaryKey(),
  displayName: text("display_name").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});
export const jwtAuthCredentials = createCredentialsTable("sqlite"); // child of users via subject
export const jwtAuthRefreshTokens = createRefreshTokenTable("sqlite");
export const idempotencyTables = createIdempotencyTables("sqlite");

export const orders = sqliteTable(
  "orders",
  {
    id: entityIdColumn("sqlite", "id").primaryKey(),
    number: text("number").notNull(),
    customerId: text("customer_id").notNull(),
    status: text("status").notNull(),
    totalMinor: integer("total_minor").notNull(), // integer minor units or decimal string — never float
    idempotencyKey: text("idempotency_key"),
  },
  (t) => [uniqueIndex("orders_idempotency_key_uq").on(t.idempotencyKey)],
);
```

Postgres: same factories with `"pgsql"` and `pgTable`. Generate migrations with `drizzle-kit` (`@eristack/drizzle/kit-helpers` for config).

## DB boot (`src/db/client.ts`)

```ts
import { fileURLToPath } from "node:url";
import { openDrizzle } from "@eristack/drizzle";
import * as schema from "./schema.js";

export function bootAppDatabase(sqlitePath = process.env.SQLITE_PATH) {
  // { db, dialect, location, close } — dialect from APP_DB_DIALECT / DATABASE_URL; migrations run on open
  return openDrizzle({ schema, sqlitePath, migrationsFolder: fileURLToPath(new URL("../../drizzle", import.meta.url)) });
}
```

## Express composition root (`src/main.ts`)

Multi-tenant apps mount the tenancy middleware **before** the request logger so `request.finish` is logged inside the tenant context (`@eristack/runtime#tenancy-adapters`).

```ts
import express from "express";
import { createLogger } from "@eristack/runtime/logger";
import { createLoggerMiddleware } from "@eristack/runtime/logger/express";
import { createJwtAuth } from "@eristack/access/jwt-auth";
import { createDrizzleCredentialStore, createDrizzleRefreshTokenStore } from "@eristack/access/jwt-auth/drizzle";
import { createExpressRequireAuth, createJwtAuthRouter, type AuthedRequest } from "@eristack/access/jwt-auth/express";
import { createIdempotencyGuard } from "@eristack/runtime/idempotency";
import { createDrizzleIdempotencyStore } from "@eristack/runtime/idempotency/drizzle";
import { bootAppDatabase } from "./db/client.js";
import * as schema from "./db/schema.js";
import { createOrdersRouter } from "./orders/router.js";

const { db, dialect } = await bootAppDatabase();

const jwtAuth = createJwtAuth({
  accessSecret: requireEnv("JWT_ACCESS_SECRET"),
  store: createDrizzleRefreshTokenStore({ dialect, db, table: schema.jwtAuthRefreshTokens }),
  credentials: createDrizzleCredentialStore({ dialect, db, table: schema.jwtAuthCredentials }),
  accessTokenTtl: "15m",
  refreshTokenTtl: "30d",
});
const idempotencyGuard = createIdempotencyGuard({
  store: createDrizzleIdempotencyStore({ db, tables: schema.idempotencyTables }),
  defaultLeaseMs: 60_000,
});

const app = express();
app.use(createLoggerMiddleware({ logger: createLogger({ name: "api" }) }));
app.use(express.json());
app.use("/auth", createJwtAuthRouter({ jwtAuth, refreshTokenTransport: "body" })); // login, refresh, sessions
app.get("/me", createExpressRequireAuth({ jwtAuth }), (req: AuthedRequest, res) => {
  res.json({ subject: req.auth!.subject });
});
app.use("/orders", createOrdersRouter({ db, jwtAuth, idempotencyGuard }));
app.listen(Number(process.env.PORT ?? 3001));
```

`requireEnv` is the app's own helper that throws when a secret is missing — never ship a fallback secret.

Users are created by the app (`db.insert(users)`), then `jwtAuth.registerCredentials({ subject: user.id, username, password })` — catch `UsernameTakenError` for 409.

## List endpoint: app owns the projection, data-grid owns the query

The app writes the joins and aggregates once as a Drizzle subquery; `executeDrizzleList` applies filters, search, sort, count, and paging from the parsed `DataGridQuery`. Do not hand-write `WHERE`/`ORDER BY` from query params.

```ts
// src/orders/grid.ts — shared with the React client (export from a shared package or duplicate the schema object only)
import type { DataGridSchema } from "@eristack/runtime/data-grid";
export const orderGridSchema = {
  fields: [
    { name: "number", type: "string", filterable: true, sortable: true, searchable: true },
    { name: "status", type: "enum", filterable: true, sortable: true, enumValues: ["open", "fulfilled", "cancelled"] },
    { name: "customerName", type: "string", filterable: true, sortable: true, searchable: true },
    { name: "totalMinor", type: "number", filterable: true, sortable: true },
  ],
  defaultSorts: [{ field: "number", dir: "desc" }],
  defaultPageSize: 20,
  maxPageSize: 100,
} satisfies DataGridSchema;

// src/orders/list-orders.ts
import { eq } from "drizzle-orm";
import { columnsFromSource, executeDrizzleList } from "@eristack/runtime/data-grid/drizzle";
import { Money, formatMoney } from "@eristack/primitives/money";

export function listOrders(db: AppDb, query: DataGridQuery) {
  const source = db
    .select({ id: orders.id, number: orders.number, status: orders.status,
              customerName: customers.name, totalMinor: orders.totalMinor })
    .from(orders)
    .innerJoin(customers, eq(orders.customerId, customers.id))
    .as("order_grid");
  return executeDrizzleList({
    dialect: "sqlite", db, source, query, schema: orderGridSchema,
    columns: columnsFromSource(source, orderGridSchema),
    map: (row) => ({ ...row, total: formatMoney(Money.ofMinor(row.totalMinor, "USD")) }),
  });
}
```

```ts
// src/orders/router.ts
import { Router, type Request } from "express";
import { createDataGridMiddleware, toDataGridBody, toDataGridErrorResponse, applyRestResponse } from "@eristack/runtime/data-grid/express";
import { wrapIdempotentHandler } from "@eristack/runtime/idempotency/express";
import { createExpressRequireAuth, type AuthedRequest } from "@eristack/access/jwt-auth/express";

export function createOrdersRouter({ db, jwtAuth, idempotencyGuard }: Deps): Router {
  const router = Router();
  const requireAuth = createExpressRequireAuth({ jwtAuth });

  router.get("/", requireAuth, createDataGridMiddleware(orderGridSchema), async (req: AuthedRequest, res) => {
    try {
      res.json(toDataGridBody(await listOrders(db, req.dataGridQuery!)));
    } catch (error) {
      applyRestResponse(res, toDataGridErrorResponse(error)); // 400 INVALID_QUERY for bad filters
    }
  });

  router.post("/", requireAuth, wrapIdempotentHandler(
    {
      guard: idempotencyGuard,
      scopeFromReq: (req: Request) => ({ scope: `user:${(req as AuthedRequest).auth!.subject}:POST /orders` }),
    },
    async (req: Request) => createOrder(db, { ...req.body, idempotencyKey: req.header("Idempotency-Key")! }),
  ));
  return router;
}
```

## Create endpoint: HTTP guard **and** domain UNIQUE

`wrapIdempotentHandler` replays the stored response for a repeated `Idempotency-Key` (200) and returns 409 while the first request is in flight or the body hash differs. It does not protect against two different keys for the same intent, or against the guard row expiring — the domain `UNIQUE(idempotency_key)` does. On a unique violation, return the row that won the race.

```ts
import { eq } from "drizzle-orm";
import { generateEntityId } from "@eristack/primitives/entity-id";

export async function createOrder(db: AppDb, input: { customerId: string; idempotencyKey: string }) {
  const existing = await findByKey(db, input.idempotencyKey);
  if (existing) return existing;
  const id = generateEntityId();
  try {
    await db.insert(orders).values({ id, number: `ORD-${id.slice(0, 8).toUpperCase()}`, customerId: input.customerId,
                                     status: "open", totalMinor: 0, idempotencyKey: input.idempotencyKey });
  } catch (err) {
    const raced = isUniqueViolation(err) ? await findByKey(db, input.idempotencyKey) : null;
    if (!raced) throw err;
    return raced;
  }
  return (await findByKey(db, input.idempotencyKey))!;
}
// isUniqueViolation: sqlite code SQLITE_CONSTRAINT_UNIQUE; postgres code "23505".
```

Use `@eristack/business/doc-number` instead of the `ORD-<id>` placeholder for real document numbers.

## Nest variant

The app's `DatabaseModule` provides the DB under an app token; package modules take it through `registerAsync`.

```ts
import { Module } from "@nestjs/common";
import { APP_INTERCEPTOR } from "@nestjs/core";
import { LoggerModule, LoggingInterceptor } from "@eristack/runtime/logger/nest";
import { JwtAuthModule } from "@eristack/access/jwt-auth/nest";
import { DataGridModule } from "@eristack/runtime/data-grid/nest";

@Module({
  imports: [
    LoggerModule.forRoot({ createOptions: { name: "api" } }),
    DataGridModule.register({ schema: orderGridSchema }),
    DatabaseModule, // exports APP_DATABASE = { db, dialect }
    JwtAuthModule.registerAsync({
      inject: [APP_DATABASE],
      useFactory: ({ db, dialect }: AppDatabase) => ({
        jwtAuth: createJwtAuth({
          accessSecret: requireEnv("JWT_ACCESS_SECRET"),
          store: createDrizzleRefreshTokenStore({ dialect, db, table: schema.jwtAuthRefreshTokens }),
          credentials: createDrizzleCredentialStore({ dialect, db, table: schema.jwtAuthCredentials }),
        }),
        refreshTokenTransport: "body",
      }),
    }),
  ],
  controllers: [MeController, OrdersController],
  providers: [{ provide: APP_INTERCEPTOR, useClass: LoggingInterceptor }],
})
export class AppModule {}
```

Controllers protect routes with `@UseGuards(JwtAuthGuard)` from `@eristack/access/jwt-auth/nest` and read the parsed grid query via `@eristack/runtime/data-grid/nest` (`#jwt-auth-adapters`, `#data-grid-adapters`).

## React client

The app owns the base URL, token storage, and `QueryClient`; providers come from the packages.

```tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createJwtAuthClient, createLocalStorageTokenStorage } from "@eristack/access/jwt-auth/client";
import { JwtAuthProvider, useJwtAuth } from "@eristack/access/jwt-auth/react";
import { createIdempotencyClientFetch } from "@eristack/runtime/idempotency/client";

const auth = createJwtAuthClient({
  baseUrl: () => import.meta.env.VITE_API_BASE_URL ?? "",
  storage: createLocalStorageTokenStorage("app"),
  credentials: "same-origin",
  fetch,
});

createRoot(el).render(
  <QueryClientProvider client={new QueryClient()}>
    <JwtAuthProvider client={auth}><App /></JwtAuthProvider>
  </QueryClientProvider>,
);

// Idempotent create: one key per submit *intent*, reused across retries, cleared on success.
const idempotentFetch = createIdempotencyClientFetch();
function useCreateOrder() {
  const { client } = useJwtAuth();
  const keyRef = useRef<string | null>(null);
  return async (customerId: string) => {
    keyRef.current ??= crypto.randomUUID();
    const token = await client.ensureAccessToken();
    const res = await idempotentFetch("/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ customerId }),
      idempotencyKey: keyRef.current,
    });
    if (res.ok) keyRef.current = null;
    return res;
  };
}
```

List screens serialize grid state with `@eristack/runtime/data-grid` search-param helpers (`#data-grid-core`) and render with `@eristack/ui/list-shell` + `@eristack/ui/filter-builder` (`#ui-package-stack`).

## Before a backend exists

Prototype the same routes in the browser with `@eristack/backseat` (`#backseat-then-backend`), then swap the base URL. Document totals in Backseat handlers still go through `@eristack/business/qups` / `@eristack/primitives/money` — never `Number(line.total)` sums.

## Tests

- Persistence: boot the real schema on SQLite (`bootAppDatabase(":memory:")` with `APP_DB_DIALECT=sqlite`) and exercise the store-backed routes with `supertest` or direct handler calls.
- Idempotency: send the same `Idempotency-Key` twice → one row, same body; two keys racing → one row via UNIQUE.
- Do not swap in `/testing` memory stores for the production path test.
