---
name: schema-first-tables
description: >
  @eristack/schema schema-first workflow: defineTable in schema/*.schema.ts, eristack-schema
  generate/check workspace drift, Postgres parity, provider-aware Prisma fragments — when to
  hand-write qups/money injections instead of codegen.
metadata:
  author: eristack
  version: "0.1"
  type: core
  library: "@eristack/ai-knowledge"
sources:
  - packages/ai/ai-knowledge/knowledge/schema-first-tables.md
---

# Schema-first tables

Load `knowledge/schema-first-tables.md` before adding or changing library DDL.

1. Edit `schema/*.schema.ts` + `eristack-schema.config.ts` — never generated `tables.generated.ts` / `prisma/*.{postgresql,sqlite}.prisma`.
2. `eristack-schema generate` then commit; CI `eristack-schema check --workspace`.
3. Postgres cross-ORM guarantee = `eristack-schema parity` on `ERISTACK_PRISMA_TEST_PG_URL`; SQLite timestamp bytes are not guaranteed.
4. Hand-write only injected primitive columns, app domain tables, or unsupported IR features.