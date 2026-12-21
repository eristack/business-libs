---
name: prisma-core
description: >
  @eristack/prisma app-owned boot: openPrisma({ PrismaClient }) → { prisma, dialect, location,
  close } with lazy driver adapters, APP_DB_DIALECT / DATABASE_URL resolution, redacted Postgres
  URLs. @eristack/prisma/schema: composePrismaSchema, eristack-prisma schema sync, prisma.config
  helpers. Adapters never import app clients — structural PrismaClientLike only.
metadata:
  author: eristack
  version: "0.1"
  type: core
  library: "@eristack/prisma"
sources:
  - packages/groups/prisma/docs/getting-started.md
  - packages/groups/prisma/docs/schema-fragments.md
---

# @eristack/prisma

```ts
import { PrismaClient } from "./prisma/generated/client.js";
import { openPrisma } from "@eristack/prisma";

const { prisma, dialect, location, close } = await openPrisma({ PrismaClient });
```

## Checklist

1. `eristack-prisma schema sync … --provider postgresql|sqlite` (or env) — `schema.prisma` → `schema.<provider>.prisma`; fix collision report.
2. App `prisma.config.ts` + `prisma generate`; migrations owned by the app.
3. Wire `createPrisma*Store(prisma)` from each package subpath — same tables as Drizzle adapters.
4. Use `runInTransaction` for multi-step adapter writes; `isUniqueViolation` / `isRecordNotFound` at boundaries.

Cross-cutting adapter pattern: `@eristack/ai-knowledge` → `knowledge/prisma-adapters.md`.