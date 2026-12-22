---
name: jwt-auth-adapters
description: >
  @eristack/access/jwt-auth adapters: drizzle pgsql/mysql/sqlite RefreshTokenStore +
  CredentialStore (jwt_auth_credentials child of users), headless rest login/
  sessions, express createJwtAuthRouter, nest JwtAuthModule JwtAuthGuard, client
  createJwtAuthClient login, react JwtAuthProvider useJwtAuth. Use when wiring
  persistence or HTTP/frontend shells.
metadata:
  type: core
  library: '@eristack/access/jwt-auth'
sources:
  - 'eristack/business-libs:packages/groups/access/docs/jwt-auth/docs/wiring-production.md'
---

# @eristack/access/jwt-auth — Adapters

Layered adapters over the pure core. Import subpaths; do not reimplement refresh/login logic in Express/Nest/React.

## Setup

```ts
import { createJwtAuth } from "@eristack/access/jwt-auth";
import {
  createCredentialsTable,
  createDrizzleCredentialStore,
  createDrizzleRefreshTokenStore,
  createRefreshTokenTable,
} from "@eristack/access/jwt-auth/drizzle";
import { createJwtAuthRouter, createExpressRequireAuth } from "@eristack/access/jwt-auth/express";

// App owns `users`. Credentials table is a child (subject = user id), not `users`.
const refreshTokens = createRefreshTokenTable("pgsql"); // not "pg"
const credentialsTable = createCredentialsTable("pgsql"); // jwt_auth_credentials

const auth = createJwtAuth({
  accessSecret: process.env.JWT_ACCESS_SECRET!,
  store: createDrizzleRefreshTokenStore({ dialect: "pgsql", db, table: refreshTokens }),
  credentials: createDrizzleCredentialStore({
    dialect: "pgsql",
    db,
    table: credentialsTable,
  }),
});

app.use("/auth", createJwtAuthRouter({ jwtAuth: auth }));
app.get("/me", createExpressRequireAuth({ jwtAuth: auth }), (req, res) => {
  res.json({ subject: req.auth!.subject });
});
```

## Core Patterns

### Drizzle dialects

```ts
createRefreshTokenTable("pgsql");
createCredentialsTable("mysql");
createRefreshTokenTable("sqlite");
```

Dialect name is `pgsql`, not `pg`. Default credentials table: `jwt_auth_credentials`.

### Prisma (production)

```ts
import {
  createPrismaCredentialStore,
  createPrismaRefreshTokenStore,
} from "@eristack/access/jwt-auth/prisma";
// eristack-prisma schema sync @eristack/access/jwt-auth/prisma/schema.postgresql.prisma --provider postgresql
// Definitions: packages/groups/access/schema/jwt-auth*.schema.ts → eristack-schema generate (do not edit *.generated.ts)

const auth = createJwtAuth({
  accessSecret: process.env.JWT_ACCESS_SECRET!,
  store: createPrismaRefreshTokenStore(prisma),
  credentials: createPrismaCredentialStore(prisma),
});
```

Fragment: scalar `subject` only — add `@relation` to app `users` in owned schema files. SQLite: share one DB with Drizzle (`openPrisma` / adapter `unixepoch-ms`); UUID v7 ids; absent `claims` are omitted (SQL `NULL`).

### Headless REST then framework shells

```ts
import { createRestActions, createRequireAuth } from "@eristack/access/jwt-auth/rest";
import { JwtAuthModule, JwtAuthGuard } from "@eristack/access/jwt-auth/nest";

const actions = createRestActions({
  jwtAuth: auth,
  refreshTokenTransport: "body-or-cookie",
});

// POST /auth/login, POST /auth/change-password
// GET /auth/sessions + DELETE /auth/sessions/:sessionId (Bearer access)
// POST /auth/issue is OFF by default — it signs a token for ANY subject.
JwtAuthModule.register({ jwtAuth: auth });

// Only if you must expose HTTP issue:
// createJwtAuthRouter({
//   jwtAuth: auth,
//   enableIssue: true,
//   authorizeIssue: (req) => req.headers["x-service-key"] === process.env.SERVICE_KEY,
// });
// JwtAuthModule.register({
//   jwtAuth: auth,
//   enableIssue: true,
//   authorizeIssue: (req) => req.headers.get("x-service-key") === process.env.SERVICE_KEY,
// });
// allowedIssueClaims defaults to [] (caller claims dropped unless listed).
```

Express/Nest only map req/res onto `/rest`. Business rules stay in core.

### Headless client + headless React (TanStack)

```ts
import {
  createJwtAuthClient,
  createLocalStorageTokenStorage,
} from "@eristack/access/jwt-auth/client";
import {
  JwtAuthProvider,
  useJwtAuth,
  useAuthSessions,
  useLogin,
  createLoginFormOptions,
} from "@eristack/access/jwt-auth/react";
import { useForm } from "@tanstack/react-form";

// /client = HTTP + token machine (framework-agnostic base for Vue/Svelte later)
const client = createJwtAuthClient({
  refreshCoordinator: { crossTabLock: true, maxNetworkRetries: 3 },
  baseUrl: () => appConfig.apiBaseUrl,
  storage: createLocalStorageTokenStorage(),
  getHeaders: () => ({ "X-Tenant": tenantId }),
});

function Profile() {
  const { status } = useJwtAuth(); // subscribe bridge — not Query cache
  const sessions = useAuthSessions(); // TanStack Query → client.listSessions
  const login = useLogin();

  const form = useForm({
    ...createLoginFormOptions({
      onSubmit: async (value) => {
        await login.mutateAsync(value);
      },
    }),
  });
}
```

App mounts `QueryClientProvider`. Package ships no form UI.

### Sessions grid (`/session-grid`)

`auth.listActiveSessions(subject)` → `AuthSession[]` (core, no data-grid). `listSessionsGrid(auth, subject, query?)` from `@eristack/access/jwt-auth/session-grid` applies the data-grid query. `auth.listSessions`, `client.listSessions`, `useAuthSessions` are `@deprecated` (still work; move to `/session-grid` with the group migration).

### Dual-target client (Horizon A → B)

One `createJwtAuthClient` — change `baseUrl` only. Backseat: `registerJwtAuthBackseat(api, { basePath: "/auth" })` → `/api/auth/login`. Express: `app.use("/auth", createJwtAuthRouter(...))` → `/auth/login`. Keep `refreshTokenTransport` identical. Full parity table: `docs/dual-target.md`.

## Common Mistakes

### CRITICAL Name the credentials table `users`

Wrong:

```ts
createCredentialsTable("pgsql", "users");
```

Correct:

```ts
// App schema: users + jwt_auth_credentials (subject → users.id)
createCredentialsTable("pgsql");
```

### CRITICAL Use dialect `"pg"` instead of `"pgsql"`

Wrong:

```ts
createRefreshTokenTable("pg");
```

Correct:

```ts
createRefreshTokenTable("pgsql");
```

### HIGH Duplicate login/refresh handlers in Express instead of using `/rest`

Wrong:

```ts
app.post("/login", async (req, res) => {
  const pair = await auth.login(req.body);
  res.json(pair);
});
```

Correct:

```ts
app.use("/auth", createJwtAuthRouter({ jwtAuth: auth }));
```

### HIGH Ship React UI widgets from `@eristack/access/jwt-auth/react`

Wrong:

```text
import { LoginForm } from "@eristack/access/jwt-auth/react";
```

Correct:

```ts
import { JwtAuthProvider, useJwtAuth } from "@eristack/access/jwt-auth/react";
// compose your own forms with useJwtAuth().login
```

### HIGH Let the package create DB connections or invent API hosts

Adapters accept instances or getters; they do not own infrastructure.

## See also

- `jwt-auth-core` — registerCredentials/login/issue/verify/refresh/revoke

