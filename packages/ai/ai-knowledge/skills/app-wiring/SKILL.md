---
name: app-wiring
description: >
  Composition root for apps using @eristack: openDrizzle once, package table
  factories in the app schema, db → Drizzle stores → cores → Express routers /
  Nest registerAsync modules → React providers. jwt-auth login + require-auth,
  data-grid list (app projection + executeDrizzleList), idempotent POST
  (wrapIdempotentHandler + domain UNIQUE race recovery + client key per intent).
metadata:
  type: core
  library: '@eristack/ai-knowledge'
sources:
  - 'eristack/business-libs:packages/ai/ai-knowledge/knowledge/app-wiring.md'
---

# App wiring

Full copy-paste guide: `knowledge/app-wiring.md` (Express, Nest, React, tests).

1. **One DB** — `openDrizzle({ schema, migrationsFolder })` in `src/db/client.ts`; packages never open connections.
2. **Package tables in the app schema** — `createCredentialsTable`, `createRefreshTokenTable`, `createIdempotencyTables`, … beside app tables; one `drizzle-kit generate`.
3. **Inject in order** — `db` → `createDrizzle*Store` → `createJwtAuth` / `createIdempotencyGuard` → `createJwtAuthRouter`, `createExpressRequireAuth`, `wrapIdempotentHandler` (Nest: `JwtAuthModule.registerAsync({ inject: [APP_DATABASE] })`).
4. **Lists** — app writes the join/aggregate subquery; `executeDrizzleList` + `columnsFromSource` do filter/sort/count/page; `createDataGridMiddleware` parses the query; errors via `toDataGridErrorResponse`.
5. **Creates** — HTTP guard replays duplicates; domain `UNIQUE(idempotency_key)` catches races — on unique violation return the winning row. Client: one `Idempotency-Key` per submit intent via `createIdempotencyClientFetch`, cleared on success.
6. **React** — app owns base URL, token storage, `QueryClient`; wrap in `JwtAuthProvider`.
7. **Secrets** from env with no fallback; money as minor integers or decimal strings formatted with `@eristack/primitives/money`.
8. **Tests** — real schema on SQLite `:memory:`; same key twice → one row.

