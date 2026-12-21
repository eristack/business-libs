---
name: oauth-client-core
description: >
  @eristack/access/oauth consumer: createOAuthConsumer, PKCE, 17+ IdP drivers (Google, Microsoft,
  GitHub, Apple, Okta, …), Drizzle pending store. End at jwt-auth.issueTokens.
metadata:
  type: core
  library: "@eristack/access/oauth"
sources:
  - "eristack/business-libs:packages/groups/access/docs/oauth/docs/drivers.md"
---

# OAuth client core

## Defaults

- **Production:** Drizzle `oauth_pending_logins` + allowlisted `redirect_uri` only.
- **IdPs:** import preset factories from `@eristack/access/oauth/client` — see **`OAUTH_PRESET_PROVIDER_CATALOG`**.
- **Apple:** `response_mode=form_post` → Express **POST** `/oauth/apple/callback` + `urlencoded` middleware.
- **Sessions:** `@eristack/access/jwt-auth` `issueTokens` after `completeLogin` — never use IdP access token as ERP JWT.

## Multi-IdP wiring

```ts
import { createOAuthConsumer } from "@eristack/access/oauth";
import {
  createGoogleOAuthDriver,
  createMicrosoftOAuthDriver,
  createGitHubOAuthDriver,
} from "@eristack/access/oauth/client";
import { createDrizzleOAuthPendingStore, createOAuthTables } from "@eristack/access/oauth/drizzle";

const consumer = createOAuthConsumer({
  drivers: {
    google: createGoogleOAuthDriver({ clientId, clientSecret }),
    microsoft: createMicrosoftOAuthDriver({ clientId, clientSecret, tenantId: "common" }),
    github: createGitHubOAuthDriver({ clientId, clientSecret }),
  },
  pendingStore: createDrizzleOAuthPendingStore({ db, tables: createOAuthTables("pgsql") }),
  allowedRedirectUris: [redirectUri],
});
```

Custom OIDC: `createOidcOAuthDriver` or async `createOidcOAuthDriverFromIssuer`. Custom OAuth2 APIs: `createOAuth2Driver` + `resolveProfile`.

### Prisma pending store

```ts
import { createOAuthConsumer } from "@eristack/access/oauth";
import { createPrismaOAuthPendingStore } from "@eristack/access/oauth/prisma";
// eristack-prisma schema sync @eristack/access/oauth/prisma/schema.postgresql.prisma --provider postgresql

import { createGoogleOAuthDriver } from "@eristack/access/oauth/client";

const redirectUri = "https://app.example/oauth/callback";
const oauth = createOAuthConsumer({
  drivers: { google: createGoogleOAuthDriver({ clientId, clientSecret }) },
  pendingStore: createPrismaOAuthPendingStore(prisma),
  allowedRedirectUris: [redirectUri],
});
```

Load `oauth-provider-core` only for authorization-server mode. SQLite ISO timestamps: `@eristack/prisma` codecs; share DB with Drizzle; optional `{ prisma, provider? }`.

