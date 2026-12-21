---
name: epoch-adapters
description: >
  Wire @eristack/runtime/epoch: Drizzle createEpochTables/createDrizzleEpochStore,
  Prisma createPrismaEpochStore (sync schema.sqlite.prisma or schema.postgresql.prisma with --provider),
  Express createEpochRouter, Nest EpochModule, createEpochClient,
  useEpochCachePolicy and useEpochInvalidation React hooks, registerEpochBackseat for prototypes.
metadata:
  type: adapters
  library: "@eristack/runtime/epoch"
sources:
  - "eristack/business-libs:packages/service/epoch/docs/getting-started.md"
  - "eristack/business-libs:packages/service/epoch/docs/adapters.md"
---

# Epoch adapters

## Drizzle (production)

```ts
import { createEpoch } from "@eristack/runtime/epoch";
import { createEpochTables, createDrizzleEpochStore } from "@eristack/runtime/epoch/drizzle";

const tables = createEpochTables("pgsql");
const epoch = createEpoch({ store: createDrizzleEpochStore({ db, tables }) });
```

## Prisma (production)

```ts
import { createEpoch } from "@eristack/runtime/epoch";
import { createPrismaEpochStore } from "@eristack/runtime/epoch/prisma";
// Definitions: packages/groups/runtime/schema/epoch.schema.ts → eristack-schema generate
// eristack-prisma schema sync @eristack/runtime/epoch/prisma/schema.postgresql.prisma --provider postgresql

const epoch = createEpoch({ store: createPrismaEpochStore(prisma) });
```

Table `epoch_counters` matches the Drizzle adapter — migrate between ORMs without renames. On SQLite, `updated_at` is iso text (`String`); the Prisma store uses `@eristack/prisma` timestamp helpers so Drizzle and Prisma can share one sqlite file (adapter `timestampFormat: "unixepoch-ms"` when you use epoch-ms columns elsewhere).

## Express

```ts
import { createEpochRouter } from "@eristack/runtime/epoch/express";
app.use("/api/epoch", createEpochRouter({ epoch }));
```

## Client + React Query

```ts
import { createEpochClient } from "@eristack/runtime/epoch/client";
import { useEpochCachePolicy, useEpochInvalidation } from "@eristack/runtime/epoch/react";

const client = createEpochClient({ baseUrl: API_URL, basePath: "/api/epoch" });
// useEpochCachePolicy(client, "orders", cachedEpoch) → { policy, current }
// useEpochInvalidation(client, "jobs", ["job", id], { exact: true }) → invalidates on scope bump
```

## Backseat

```ts
import { registerEpochBackseat } from "@eristack/backseat/modules/epoch";

registerEpochBackseat(api, { basePath: "/epoch" });
```

Default routes under `/epoch`. See `docs/getting-started.md`.

