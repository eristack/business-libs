# @eristack/schema

Define tables once in TypeScript; normalize to **TableIR** (`schemaVersion: 1`); generate typed Drizzle tables and Prisma fragments; verify drift and Postgres parity.

- **Core** (`@eristack/schema`) — field builders, `FieldSpec`, inference helpers
- **DB** (`@eristack/schema/db`) — `defineTable`, `defineTableSet`, `loadSchemaConfig`, `runGenerate`, `runCheck`
- **CLI** — `eristack-schema generate|check|describe|parity` (see `docs/cli.md`)
- **Generators** — `./db/drizzle`, `./db/prisma`, `./db/parity` (live Postgres compare)

Docs: [`docs/index.md`](./docs/index.md)

```ts
import { defineSchemaConfig } from "@eristack/schema/db";

export default defineSchemaConfig({
  outputs: [
    {
      definition: "./src/schema/widgets.schema.ts",
      drizzle: { out: "./src/generated/drizzle/tables.generated.ts" },
      prisma: { out: "./prisma/widgets.{provider}.prisma" },
    },
  ],
});
```

```bash
pnpm exec eristack-schema generate
pnpm exec eristack-schema check --workspace --root .
```