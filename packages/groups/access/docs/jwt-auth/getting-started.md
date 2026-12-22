---
title: Getting started
description: Install, wire memory stores, and run register → login → verify → refresh → revoke
sidebar_position: 2
---

# Getting started

This guide gets you from `pnpm add` to a complete session lifecycle in a single file. No database, no HTTP server — just the core, so the moving parts stay visible.

> **Production / Vercel:** use Drizzle credential + refresh stores against **Postgres** ([Database](./database.md)). `createMemory*Store` is for tests and local scratch — serverless instances do not share memory, so logins and refresh rotation will break if you ship memory stores.

Swap in Drizzle and routes ([HTTP adapters](./http.md)) once the flow makes sense.

## Installation

```bash
pnpm add @eristack/access
```

The core needs nothing else. Optional peers are pulled in only by the entry point you import:

| Entry | Peer you must already have |
| --- | --- |
| `@eristack/access/jwt-auth` | — (bundles `jose`) |
| `@eristack/access/jwt-auth/testing` | — (memory stores; tests only) |
| `@eristack/access/jwt-auth/drizzle` | `drizzle-orm` + your driver |
| `@eristack/access/jwt-auth/rest` | — |
| `@eristack/access/jwt-auth/express` | `express` |
| `@eristack/access/jwt-auth/nest` | `@nestjs/common`, `@nestjs/core` |
| `@eristack/access/jwt-auth/client` | — (uses `fetch`) |
| `@eristack/access/jwt-auth/react` | `react`, `@tanstack/react-query`, `@tanstack/react-form` |

## Create the auth instance

`createJwtAuth` is the only factory in core. It takes a secret, a refresh-token store, and — if you want password login — a credential store.

```ts
import { createJwtAuth } from "@eristack/access/jwt-auth";
import {
  createMemoryCredentialStore,
  createMemoryRefreshTokenStore,
} from "@eristack/access/jwt-auth/testing";

const auth = createJwtAuth({
  accessSecret: appConfig.jwtAccessSecret,
  store: createMemoryRefreshTokenStore(),
  credentials: createMemoryCredentialStore(),
  accessTokenTtl: "15m",
  refreshTokenTtl: "30d",
  issuer: "acme-erp",
});
```

| Option | Default | Notes |
| --- | --- | --- |
| `accessSecret` | *required* | `string` (≥ 32 characters) or `Uint8Array` key for HS256. Tests may set `allowWeakSecret: true`. |
| `store` | *required* | `RefreshTokenStore` — memory for tests, Drizzle in production |
| `credentials` | `undefined` | `CredentialStore`; required for `login` / `registerCredentials` / `changePassword` |
| `accessTokenTtl` | `"15m"` | `"30s"`, `"15m"`, `"2h"`, `"7d"`, or milliseconds |
| `refreshTokenTtl` | `"30d"` | same duration syntax |
| `issuer` | `undefined` | sets and verifies `iss` |
| `audience` | `undefined` | sets and verifies `aud` (string or array) |
| `defaultClaims` | `undefined` | merged into every access token |
| `clock` | system | inject `{ now(): Date }` in tests |

A short secret throws `ConfigurationError` immediately, so misconfiguration fails at boot rather than at the first login.

> **Memory stores are for tests and prototypes.** They lose every session on restart and do not work across processes. Move to [Drizzle stores](./database.md) before anyone else uses your app.

## Attach credentials to an existing user

Your application owns the `users` table. `registerCredentials` links a username and password to a user you already created — `subject` is that user's id.

```ts
const user = await db.insert(users).values({ id: "user_1", displayName: "Ada" }).returning();

await auth.registerCredentials({
  subject: user.id,       // your user id — never a jwt-auth-owned id
  username: "Ada ",       // trimmed and lowercased to "ada"
  password: "correct horse battery",  // ≥ 8 characters, scrypt-hashed
});
```

If the username is taken you get `UsernameTakenError`. If that subject already has credentials you get a `ConfigurationError` telling you to use `changePassword` — one credential row per user, by design. Details in [Credentials](./credentials.md).

## Log in

```ts
const tokens = await auth.login({
  username: "ada",
  password: "correct horse battery",
  claims: { role: "admin" },   // optional, merged into the access token
});
```

You get a `TokenPair`:

```ts
{
  accessToken: "eyJhbGciOiJIUzI1NiJ9…",
  refreshToken: "u3Yq…",                     // opaque, not a JWT
  accessTokenExpiresAt: Date,
  refreshTokenExpiresAt: Date,
  tokenType: "Bearer",
  sessionId: "9f2c…",                        // this device's refresh record id
}
```

Any wrong or unknown username, wrong password, or disabled credential raises the same `InvalidCredentialsError` — deliberately indistinguishable so attackers cannot enumerate usernames.

Not using passwords? Verify the user however you like (SSO, magic link, API key) and call `issueTokens({ subject, claims })` instead. See [Tokens & refresh](./tokens-and-refresh.md#issuing-without-a-password).

## Verify an access token

```ts
import { InvalidAccessTokenError } from "@eristack/access/jwt-auth";

try {
  const verified = await auth.verifyAccessToken(tokens.accessToken);
  verified.subject;         // "user_1"
  verified.claims.role;     // "admin"
  verified.claims.exp;      // numeric expiry
} catch (error) {
  if (error instanceof InvalidAccessTokenError) {
    // expired, tampered, wrong issuer/audience, or missing `sub`
  }
}
```

No database round-trip happens here. That is the point of a short TTL: verification is cheap, and revocation is handled on the refresh side.

## Refresh (rotation)

```ts
const next = await auth.refresh(tokens.refreshToken);
// next.refreshToken !== tokens.refreshToken — the old one is now dead
```

Every refresh mints a **new** refresh token in the same family and marks the previous one replaced. Presenting an already-used token is treated as theft: the whole family is revoked and `RefreshTokenReuseError` is thrown. Always store the token you just received and discard the old one.

## List and revoke sessions

```ts
const sessions = await auth.listSessions(user.id);
sessions.items;      // [{ id, familyId, createdAt, expiresAt }]
sessions.pageInfo;   // { mode: "offset", page, pageSize, total, … }

await auth.revokeSession({ sessionId: sessions.items[0]!.id, subject: user.id });
```

`listSessions` returns a [`DataGridResult`](/docs/data-grid), so the same filter/sort/paginate contract you use for orders works for devices. See [Sessions](./sessions.md).

## Revoke

```ts
await auth.revoke(next.refreshToken);      // log out this device
await auth.revokeAllForSubject(user.id);   // log out everywhere
```

`revoke` is idempotent — an unknown or already-revoked token resolves silently instead of throwing, which keeps logout endpoints simple.

## The whole loop

```ts
const auth = createJwtAuth({
  accessSecret: appConfig.jwtAccessSecret,
  store: createMemoryRefreshTokenStore(),
  credentials: createMemoryCredentialStore(),
});

await auth.registerCredentials({ subject: "user_1", username: "ada", password: "password123" });

const pair = await auth.login({ username: "ada", password: "password123" });
const me = await auth.verifyAccessToken(pair.accessToken);

const rotated = await auth.refresh(pair.refreshToken);
const sessions = await auth.listSessions(me.subject);

await auth.revokeSession({ sessionId: sessions.items[0]!.id, subject: me.subject });
```

## Then add the shells

You now have the whole business surface. Everything else is transport:

```ts
import { createJwtAuthRouter } from "@eristack/access/jwt-auth/express";

app.use(express.json());
app.use("/auth", createJwtAuthRouter({ jwtAuth: auth, refreshTokenTransport: "body" }));
```

That single mount gives you `POST /auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/logout-all`, `/auth/change-password`, `GET /auth/sessions`, and `DELETE /auth/sessions/:sessionId`. `POST /auth/issue` is **off by default** because it signs a token for ANY subject; enable it only with `enableIssue: true` and `authorizeIssue`. The full route table lives in [HTTP adapters](./http.md).

## Whole-app wiring

`@eristack/ai-knowledge#app-wiring` shows jwt-auth inside a complete composition root: app `users` table + credential/refresh tables in one schema, `openDrizzle`, the router at `/auth`, a protected `/me`, the Nest `registerAsync` variant, and the React `JwtAuthProvider` client. Copy it rather than inventing a second wiring pattern.

## Next steps

- [Concepts](./concepts.md) — users vs credentials vs families, and why sessions are refresh tips
- [Credentials](./credentials.md) — signup, login, password changes, disabling
- [Tokens & refresh](./tokens-and-refresh.md) — rotation, reuse detection, claims
- [Security](./security.md) — read before production

