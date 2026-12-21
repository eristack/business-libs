---
title: Database
description: Drizzle tables for pending logins and provider artifacts.
---

# Database

```ts
import { createOAuthTables } from "@eristack/access/oauth/drizzle";

const tables = createOAuthTables("pgsql", "oauth");
```

| Table | Purpose |
| --- | --- |
| `oauth_pending_logins` | PKCE verifier + state (consumer callback) |
| `oauth_provider_clients` | Registered partner apps |
| `oauth_provider_authorization_codes` | One-time codes |
| `oauth_provider_access_tokens` | Opaque integrator access tokens |

Stores: `createDrizzleOAuthPendingStore`, `createDrizzleOAuthProviderStore`. CI: `tests/drizzle.integration.test.ts` (pending login path).

Tests: `@eristack/access/oauth/testing` memory stores only.

## Prisma

```bash
pnpm add @eristack/prisma @prisma/client
```

```ts
import {
  createPrismaOAuthPendingStore,
  createPrismaOAuthProviderStore,
} from "@eristack/access/oauth/prisma";

// pnpm exec eristack-prisma schema sync @eristack/access/oauth/prisma/schema.postgresql.prisma --provider postgresql
const pendingStore = createPrismaOAuthPendingStore(prisma);
const providerStore = createPrismaOAuthProviderStore(prisma);
```

Definitions: `schema/oauth.schema.ts` → `eristack-schema generate`. Table names match `createOAuthTables("pgsql")` defaults (`oauth_*`). Prisma `iso` timestamps are `String` on SQLite (same text as Drizzle) and `DateTime` on Postgres; stores use `@eristack/prisma` `toPrismaIsoTimestamp` / `fromPrismaTimestamp` at the boundary. On SQLite, Drizzle and Prisma stores can share one file when the app adapter uses `timestampFormat: "unixepoch-ms"` for `DateTime` fields elsewhere and the ISO columns stay plain text. Optional `{ prisma, provider? }` overrides provider detection. `consume` / `consumeAuthorizationCode` use `$transaction` for read-delete atomicity. Do not edit `tables.generated.ts` or `prisma/oauth.*.prisma` by hand.

