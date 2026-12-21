# @eristack/schema

Define tables once in TypeScript; normalize to **TableIR** (`schemaVersion: 1`); generate typed Drizzle tables and Prisma models (Postgres, SQLite, MySQL for Drizzle) in upcoming releases.

- **Core** (`@eristack/schema`) — field builders, `FieldSpec`, inference helpers
- **DB** (`@eristack/schema/db`) — `defineTable`, `defineTableSet`, `normalizeTable`, `InferRow` / `InferInsert`
- **Generators** — `./db/drizzle`: `generateDrizzleModule`, `drizzleDdl`; `./db/prisma`, `./db/parity` (planned)

Docs: [`docs/index.md`](./docs/index.md)

```ts
import { defineTable, id, text, normalizeTable } from "@eristack/schema/db";

const ir = normalizeTable(
  defineTable({
    name: "widgets",
    columns: { id: id().primaryKey(), label: text() },
  }),
);
```