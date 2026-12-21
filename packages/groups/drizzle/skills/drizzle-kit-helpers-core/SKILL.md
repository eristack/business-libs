---
name: drizzle-kit-helpers-core
description: >
  @eristack/drizzle/kit-helpers eristackProdPostgresConfig(schema) / eristackTestSqliteConfig(schema)
  / defineEristackDrizzleConfig({ dialect, schema, out, dbCredentialsEnv?, migrationsFolder? }) —
  conventional drizzle-kit configs (postgresql reads DATABASE_URL, sqlite reads SQLITE_URL, separate
  out folders per dialect) for apps composing Eristack Drizzle tables. Dev-only; URL read from env
  at call time. Not MySQL.
metadata:
  author: eristack
  version: "0.1"
  type: core
  library: "@eristack/drizzle/kit-helpers"
sources:
  - packages/groups/drizzle/docs/kit-helpers/getting-started.md
---

# @eristack/drizzle/kit-helpers

Two configs per app, one schema file, zero drift in env names and output folders.

```ts
// drizzle.config.ts
import { defineConfig } from "drizzle-kit";
import { eristackProdPostgresConfig } from "@eristack/drizzle/kit-helpers";

export default defineConfig(eristackProdPostgresConfig("./src/db/schema.ts"));
```

```ts
// drizzle.config.test.ts
import { defineConfig } from "drizzle-kit";
import { eristackTestSqliteConfig } from "@eristack/drizzle/kit-helpers";

export default defineConfig(eristackTestSqliteConfig("./src/db/schema.ts"));
```

```ts
import { defineEristackDrizzleConfig } from "@eristack/drizzle/kit-helpers";

defineEristackDrizzleConfig({
  dialect: "postgresql",
  schema,
  out,
  dbCredentialsEnv: "REPORTING_DATABASE_URL",
  migrationsFolder,
});
```

## Checklist

1. `schema.ts` exports Eristack tables (`createIdempotencyTables(DIALECT)`, `createOutboxTables`, `createRbacTables`, …) plus app tables with `entityIdColumn` PKs; `DIALECT` from `DRIZZLE_DIALECT` env (your convention).
2. Scripts: `db:generate`, `db:migrate`, `db:generate:test` (`DRIZZLE_DIALECT=sqlite … --config drizzle.config.test.ts`), `db:check`.
3. CI: `pnpm db:generate && git diff --exit-code drizzle/`.
4. Load `.env` before the config runs — URL is read from `process.env` at call time (empty string if unset).
5. Separate `out` folders per dialect.

## Do not

- Use for runtime connections (`drizzle(pool)` in `db.ts`).
- Point pg and sqlite at one `out` folder.
- Expect MySQL — union is `postgresql | sqlite`.
- Keep the old `dbCredentials` spread workaround (pre-0.1.x literal-string bug is fixed).

