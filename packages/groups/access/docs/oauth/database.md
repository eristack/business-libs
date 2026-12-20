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

// eristack-prisma schema sync @eristack/access/oauth/prisma/schema.prisma
const pendingStore = createPrismaOAuthPendingStore(prisma);
const providerStore = createPrismaOAuthProviderStore(prisma);
```

Table names match `createOAuthTables("pgsql")` defaults (`oauth_*`). ISO timestamp columns are `String` in the fragment (same as sqlite text storage). `consume` / `consumeAuthorizationCode` use `$transaction` for read-delete atomicity.

