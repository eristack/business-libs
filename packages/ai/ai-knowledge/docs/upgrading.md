---
title: Upgrading @eristack packages
description: Canonical guide — read this file only. Do not open per-package docs/backseat.md files for upgrades or Backseat wiring; everything needed is below.
---

# Upgrading @eristack packages

**Canonical guide — read this file only.** Do not open per-package `docs/backseat.md` files for upgrades or Backseat wiring; everything needed is below.

For agents: load `@eristack/ai-knowledge#upgrading-eristack` (same content). Token budget: **this one document** + optional package skill only when editing that package’s **production** adapters (`./drizzle`, `./express`).

---

## 1. Discover versions (30 seconds)

```bash
# All @eristack deps in your app
pnpm outdated '@eristack/*'

# One package
pnpm npm view @eristack/backseat version
pnpm npm view @eristack/access versions --json
```

| Source | URL / path |
| --- | --- |
| Site changelog | `https://eristack.dev/{slug}/changelog` — e.g. `backseat`, `jwt-auth`, `doc-number` |
| npm | `@eristack/{name}` |
| Monorepo pending release | `.changeset/*.md`, `pnpm changeset status` |

**After bump:** read changelogs for packages you actually depend on, run typecheck/tests, load **one** package skill only if that package’s **production** wiring changed.

---

## 2. Install / semver (consumer)

```bash
pnpm add @eristack/backseat@^0.1.0
pnpm add @eristack/access@^0.4.0 @eristack/business@^0.3.0  # examples — use npm/changelog for real floors
```

### Optional Backseat peer (when importing `@eristack/*/backseat`)

Published apps:

```json
"peerDependencies": {
  "@eristack/backseat": "^0.1.0"
},
"peerDependenciesMeta": {
  "@eristack/backseat": { "optional": true }
},
"devDependencies": {
  "@eristack/backseat": "^0.1.0"
}
```

| Rule | Why |
| --- | --- |
| Peers use **`^0.1.0`**, never `workspace:*` on npm | Changesets + consumers resolve semver |
| Monorepo **devDependencies** stay `workspace:*` | Local linking |
| Backseat **`0.1.x`** does not force major bumps on spine packages if peer range still satisfies | `onlyUpdatePeerDependentsWhenOutOfRange` |

**Do not** ship IndexedDB Backseat as production persistence. Production = **`./drizzle`**, **`./express`**, **`./react`**, **`./client`**.

### 2.1 `@eristack/*/testing` subpaths (Vitest only)

Several packages export memory stores and sqlite helpers on **`./testing`** — not for production imports:

| Package | `./testing` exports (examples) |
| --- | --- |
| `@eristack/business/hash-chained-ledger/testing` | `setupHclSqlite`, tamper helpers |
| `@eristack/access/jwt-auth/testing` | memory credential + refresh stores |
| `@eristack/business/qups/testing` | memory profile + line stores |
| `@eristack/business/doc-number/testing` | memory format + sequence stores |
| `@eristack/access/rbac/testing` | memory RBAC store |
| `@eristack/runtime/epoch/testing` | memory epoch store |
| `@eristack/files/file-manager/testing` | memory storage driver + file record store |
| `@eristack/business/valuations/testing` | memory layer helpers |
| `@eristack/business/financial-ledger/testing` | memory ledger re-exports |
| `@eristack/business/stock-movement/testing` | memory store helpers |
| `@eristack/backseat/testing` | `createMemoryBackseatStore` |
| `@eristack/access/abac/testing` | `createAbac`, policy fixture harness |
| `@eristack/access/pbac/testing` | `createPbac`, transition table validators |
| `@eristack/runtime/data-grid/testing` | `executeInMemoryList` (Vitest list helper) |

Prefer **`./drizzle`** in apps; use **`./testing`** only in Vitest. Main package exports stay production-facing — migration from deep test imports is incremental (D-006).

### 2.2 Zod 4 subpaths

| Package | `./zod` exports (examples) |
| --- | --- |
| `@eristack/primitives/money/zod` | money JSON + form schemas |
| `@eristack/primitives/timestamp/zod` | instant/wall JSON schemas |
| `@eristack/access/jwt-auth/zod` | login/register/refresh bodies |
| `@eristack/business/doc-number/zod` | register/update format bodies |
| `@eristack/runtime/data-grid/zod` | search params + saved view JSON |
| `@eristack/runtime/epoch/zod` | scope, bump body, cache-policy query |

Optional peer **`zod@^4`** — import `./zod` only when validating HTTP/forms.

### 2.3 ERP UI stack (first npm install)

The **UI layer** publishes as group package `@eristack/ui` **`0.1.0`** — import by subpath only (no root export).

| Step | Command / doc |
| --- | --- |
| Map + compose | `@eristack/ai-knowledge#ui-package-stack` (one guide) |
| Minimum shell | `pnpm add @eristack/ui react tailwindcss` + `@eristack/ui/design-system/tokens.css` in root CSS |
| List page | `@eristack/ui/list-shell` + `data-grid` + `@tanstack/react-query` |
| Document + lines | `@eristack/ui/doc-shell` + `line-grid` + `form-ui` + `qups` |
| In-browser spreadsheet keys | `@eristack/ui/spreadsheet-operator` (not `spreadsheet-render`) |

```bash
pnpm add @eristack/ui@^0.1.0 @eristack/runtime/data-grid@^0.2.0 @eristack/business@^0.3.0 @tanstack/react-query@^5 react
```

| Gotcha | Fix |
| --- | --- |
| Peer **`^0.0.0`** on UI packages does **not** match **`0.1.0`** after publish | Use floors from each package’s `peerDependencies` (inter-UI peers are **`^0.1.0`**) |
| Styled vs headless money fields | Headless: `@eristack/primitives/money/react/fields`; styled: `@eristack/ui/form-ui` `MoneyInput` |
| QUPS math in components | Only `@eristack/ui/line-grid` → `patchLine`; never duplicate in app inputs |
| shadcn components | App runs `shadcn add` locally — design-system is tokens + density only |

Changelog: `https://eristack.dev/ui/changelog`. Pending release: `.changeset/ui-initial.md` in the monorepo.

## 3. Backseat release train (what changed)

`@eristack/backseat@0.1.0` adds a browser mock REST engine. Eleven spine packages add:

| Subpath | Purpose |
| --- | --- |
| `@eristack/<pkg>/backseat` | Memory store factories (tests) + `register*Backseat(api)` |
| `@eristack/<pkg>/backseat/store` | `createIndexedDb*…()` for browser prototypes |

Shared REST bridge: `@eristack/runtime/store/adapters` (`registerRestLikeRoutes`, date JSON helpers).

### 3.1 Engine exports (`@eristack/backseat`)

| Import | Key symbols |
| --- | --- |
| `@eristack/backseat` | `createBackseat`, types, CRUD helpers |
| `@eristack/backseat/testing` | `createMemoryBackseatStore` — Vitest only |
| `@eristack/backseat/store` | `createIndexedDbBackseatStore({ dbName })` — **browser default** |
| `@eristack/backseat/react` | `BackseatProvider`, `BackseatDevtools`, Query hooks |
| `@eristack/runtime/store/adapters` | `registerRestLikeRoutes`, `toRestLikeRequest` |
| `@eristack/backseat/seeds` | `createErpDemoSnapshot()` |

Minimal engine:

```ts
import { createBackseat } from "@eristack/backseat";
import { createIndexedDbBackseatStore } from "@eristack/backseat/store";

export const api = createBackseat({
  store: createIndexedDbBackseatStore({ dbName: "my-erp" }),
  baseUrl: "/api",
  collections: { partners: {}, products: {} },
});
```

React shell:

```tsx
import { BackseatProvider, BackseatDevtools } from "@eristack/backseat/react";

<BackseatProvider backseat={api}>
  {children}
  {import.meta.env.DEV ? <BackseatDevtools /> : null}
</BackseatProvider>
```

### 3.2 Spine adapter matrix (complete)

Use **one shared** `dbName` across `createIndexedDb*…()` calls so all packages share one IndexedDB database. Pass one factory’s `backseatStore` into `createBackseat({ store })`.

| Package | Memory factory `@…/backseat` | IndexedDB `@…/backseat/store` | Register | Default route prefix | Register needs |
| --- | --- | --- | --- | --- | --- |
| `@eristack/access/jwt-auth` | `createBackseatJwtAuthStores()` → `{ backseatStore, credentials, refreshTokens }` | `createIndexedDbJwtAuthStores({ dbName })` | `registerJwtAuthBackseat` | `/auth` | `RestAuthConfig`: `credentials`, `store` (refresh), secrets, + optional `basePath`, `paths` |
| `@eristack/business/doc-number` | `createBackseatDocNumberStores()` → `{ backseatStore, formats, sequences }` | `createIndexedDbDocNumberStores({ dbName })` | `registerDocNumberBackseat` | `/doc-number` | `RestDocNumberConfig`: `formats`, `sequences`, + optional `basePath`, `paths` |
| `@eristack/business/qups` | `createBackseatQupsStores()` → `{ backseatStore, profiles, lines }` | `createIndexedDbQupsStores({ dbName })` | `registerQupsBackseat` | `/qups` | `CreateQupsOptions` or prebuilt `qups`, + optional `basePath` |
| `@eristack/business/stock-movement` | `createBackseatStockMovementStores()` → `{ backseatStore, ledger, movement }` | `createIndexedDbStockMovementStores({ dbName })` | `registerStockMovementBackseat` | `/stock-movement` | `movement` instance or built from stores, + optional `basePath` |
| `@eristack/business/financial-ledger` | `createBackseatFinancialLedgerStores()` → `{ backseatStore, ledger, financialLedger }` | `createIndexedDbFinancialLedgerStores({ dbName })` | `registerFinancialLedgerBackseat` | `/financial-ledger` | `financialLedger` or built from ledger store, + optional `basePath` |
| `@eristack/business/valuations` | `createBackseatValuationsStores()` → `{ backseatStore, ledger, layers }` | `createIndexedDbValuationsStores({ dbName })` | `registerValuationsBackseat` | `/valuations` | **`method`** (FIFO/LIFO/…), optional `engine`, + optional `basePath` |
| `@eristack/business/hash-chained-ledger` | `createBackseatHashChainedLedgerStores()` → `{ backseatStore, ledger }` | `createIndexedDbHashChainedLedgerStores({ dbName })` | `registerHashChainedLedgerBackseat` | `/ledger` | optional `ledger` config, + optional `basePath` |
| `@eristack/runtime/data-grid` | `createBackseatDataGridContext()` → `{ backseatStore }` | `createIndexedDbDataGridContext({ dbName })` | `registerDataGridBackseat` / `registerDataGridBackseatRoute` | per route | `{ routes: [{ path, name, loader }] }` — grid has no dedicated store |
| `@eristack/access/rbac` | `createBackseatRbacStores()` → `{ backseatStore, rbac }` | `createIndexedDbRbacStores({ dbName })` | `registerRbacBackseat` | `/rbac` | `RbacConfig` fields or prebuilt `rbac`, + optional `basePath` |
| `@eristack/access/abac` | `createBackseatAbacContext()` → `{ backseatStore }` | `createIndexedDbAbacContext({ dbName })` | `registerAbacBackseat` | `/abac` | `abac` instance (policies are code-registered), + optional `basePath` |
| `@eristack/access/pbac` | `createBackseatPbacContext()` → `{ backseatStore }` | `createIndexedDbPbacContext({ dbName })` | `registerPbacBackseat` | `/pbac` | `pbac` instance, + optional `basePath` |
| `@eristack/runtime/epoch` | `createBackseatEpochStores()` → `{ backseatStore, epochStore }` | `createIndexedDbEpochStores({ dbName })` | `registerEpochBackseat` | `/epoch` | optional prebuilt `epoch`, + optional `basePath` |
| `@eristack/files/file-manager` | `createBackseatFileManagerStores()` → `{ backseatStore, fileManager, driver }` | `createIndexedDbFileManagerStores({ dbName })` | `registerFileManagerBackseat` | `/files` | optional prebuilt `fileManager`, + optional `basePath`, `maxPresignBytes` |

**IndexedDB collection prefixes (debugging in Devtools):**

| Package | Typical Backseat collections |
| --- | --- |
| jwt-auth | `jwtAuth.credentials`, `jwtAuth.refreshTokens` |
| doc-number | `docNumber.formats`, `docNumber.sequences` |
| qups | `qups.profiles`, `qups.lines` |
| hash-chained-ledger / ledgers | `hashChainedLedger.entries` (via ledger store) |
| valuations | layer docs + ledger (see `VALUATIONS_COLLECTIONS`) |
| rbac | `rbac.roles`, `rbac.grants` (see `RBAC_COLLECTIONS`) |
| abac / pbac / data-grid | no extra collections — HTTP/actions only |
| epoch | `epoch.counters` |
| file-manager | `fileManager.files` |

### 3.3 Full ERP prototype bootstrap (copy-paste)

Single IndexedDB database (`dbName` must match across factories), jwt-auth + doc-number + shared engine:

```ts
import { createBackseat } from "@eristack/backseat";
import { createJwtAuth } from "@eristack/access/jwt-auth";
import { createDocNumber } from "@eristack/business/doc-number";
import { createIndexedDbJwtAuthStores } from "@eristack/backseat/modules/jwt-auth/store";
import { createIndexedDbDocNumberStores } from "@eristack/backseat/modules/doc-number/store";
import { registerJwtAuthBackseat } from "@eristack/backseat/modules/jwt-auth";
import { registerDocNumberBackseat } from "@eristack/backseat/modules/doc-number";

const dbName = "my-erp";

const jwt = createIndexedDbJwtAuthStores({ dbName });
const doc = createIndexedDbDocNumberStores({ dbName });

const jwtAuth = createJwtAuth({
  credentials: jwt.credentials,
  store: jwt.refreshTokens,
  accessSecret: import.meta.env.VITE_ACCESS_SECRET!, // 32 characters or more
});

const docNumber = createDocNumber({
  formats: doc.formats,
  sequences: doc.sequences,
});

export const api = createBackseat({
  store: jwt.backseatStore,
  baseUrl: "/api",
});

registerJwtAuthBackseat(api, { jwtAuth });

registerDocNumberBackseat(api, { docNumber });

export { jwtAuth, docNumber };
```

**Tests / Storybook:** swap `createIndexedDb*…` for `createBackseat*…()` from `@eristack/<pkg>/backseat` (memory).

**Graduation to production:** keep DTOs and Query keys; replace `queryFn` with `@eristack/*/client` fetchers; swap stores to `@eristack/*/drizzle`; mount Express/Nest routers from `@eristack/*/express` or `/nest`. Backseat handler source is a **hint** for backend implementers — not a shared contract.

### 3.4 jwt-auth Backseat detail

```ts
import { registerJwtAuthBackseat } from "@eristack/backseat/modules/jwt-auth";

registerJwtAuthBackseat(api, {
  jwtAuth, // from createJwtAuth
  basePath: "/auth", // default
  paths: {
    login: "/login",
    refresh: "/refresh",
    sessions: "/sessions",
    // changePassword, logout, logoutAll, revokeSession; issue only when enabled (section 4.1)
  },
});
```

Routes registered via `@eristack/runtime/store/adapters` REST bridge (same shapes as `@eristack/access/jwt-auth/rest`).

### 3.5 doc-number Backseat detail

```ts
import { registerDocNumberBackseat } from "@eristack/backseat/modules/doc-number";

registerDocNumberBackseat(api, {
  docNumber, // from createDocNumber
  basePath: "/doc-number",
  paths: {
    formats: "/formats",
    activeFormat: "/formats/active",
    formatById: "/formats/:id",
    preview: "/preview",
  },
});
```

### 3.6 data-grid Backseat detail

No persistence store — registers list routes that run your loader + `createDataGrid` parse:

```ts
import {
  registerDataGridBackseatRoute,
  registerDataGridBackseat,
} from "@eristack/backseat/modules/data-grid";

registerDataGridBackseatRoute(api, {
  path: "/api/orders",
  name: "orders.list",
  loader: async (query) => {
    /* return { items, pageInfo } from Backseat collections or in-memory rows */
  },
});

// or batch:
registerDataGridBackseat(api, { routes: [/* … */] });
```

### 3.7 valuations Backseat detail

`registerValuationsBackseat` requires **`method`** (`"fifo" | "lifo" | …`):

```ts
import { registerValuationsBackseat } from "@eristack/business/valuations/backseat";

// Omit `engine` and Backseat builds createValuationEngine() over its own store.
const engine = registerValuationsBackseat(api, { method: "fifo", basePath: "/valuations" });
```

---

## 4. Production upgrade (non-Backseat)

When a release only touches Drizzle/REST/React adapters:

1. Changelog for that `{slug}`.
2. Load **one** skill: `@eristack/<pkg>#<pkg>-adapters` (or `-core` if pure API).
3. Compare breaking changes in changelog — migrate imports/export paths, Drizzle table helpers, router mount paths.

Common stable patterns (unchanged across releases):

| Concern | Default |
| --- | --- |
| Drizzle dialect | `"pgsql"` for Postgres helpers |
| Auth | Credentials child of app `users`; refresh hashes in DB |
| Money | `Money.of(string)` / `Money.ofMinor`; never JS float literals |
| Doc numbers | `next` mutates; `peekNext` / `preview` do not |

### 4.1 Breaking changes to handle when you bump

A `0.x` patch can break. Handle the rows for packages the app uses.

| Bumping to | What changes | What to do |
| --- | --- | --- |
| `@eristack/access` 0.1.3, `@eristack/backseat` 0.1.15 | `POST /auth/issue` is no longer mounted. It signs tokens for any `subject`. | Log in with `POST /auth/login`; in an SSO callback, call `issueTokens` on the server. Only a trusted service needs the route: set `enableIssue: true` and `authorizeIssue`. Without that hook, setup throws `JWT_AUTH_ISSUE_UNAUTHORIZED_CONFIG`. |
| same | Claims sent to `/auth/issue` are dropped. | List the ones to keep in `allowedIssueClaims`. |
| `@eristack/access` 0.1.3 | `createJwtAuth` throws when `accessSecret` is under 32 characters. | Set a longer secret before you deploy. Access tokens signed with the old one stop working, and clients recover through `/auth/refresh`. `allowWeakSecret: true` is for tests only. |
| `@eristack/business` 0.1.3, `@eristack/runtime` 0.1.4 | Ids the app chooses (`"fmt-job"`, `"msg-1"`) are `text` on Postgres. They were `uuid`, which rejected them. | Run the SQL below for the tables you have. |
| `@eristack/cli` 0.1.1 | It refuses accounting, inventory, payments, messaging and files on a multi-tenant app or next to a second ORM, and any app without documents. Those answers never produced a working app. | Nothing for existing apps. |
| same | Apps generated with 0.1.0 let any signed-in user set any document status, and Submit in the web app changes nothing. | Replace the `PATCH /documents/:id` handler with the one from a fresh `eristack init`. It takes only `expectedVersion` and `action`, needs `documents.write`, and gets the new status from `transitionDocument`. |
| same | Nest apps generated with 0.1.0 serve `/doc-number/*` without sign-in, and limit only `/auth/register`. | Remove `DocNumberModule` from `apps/api/src/app.module.ts` (or pass `controller: false`), and copy `auth-limit.ts` and its `app.use("/auth", …)` line from a fresh `eristack init`. |
| same | React apps generated with 0.1.0 loop when someone opens a page signed out, until React stops them. Nest apps answer 401 and 403 in Nest's own shape instead of `{ error: { code, message } }`. | React: copy the root route in `apps/web/src/router.tsx` from a fresh `eristack init`. Nest: copy `apps/api/src/domain-error.filter.ts` from a fresh `eristack init`. |
| same | Two more bugs stay in apps generated with 0.1.0. | Multi-tenant with React: set `changeOrigin: false` on every proxy entry in `apps/web/vite.config.ts`, or sign-in cannot find the tenant. If you ran `eristack add tenancy` on an app with a sign-in extra, ABAC or React: compare `apps/api/src/app.ts` with a fresh `init` and restore the missing lines. |

```sql
-- Postgres only, and only where `id` is still uuid. Existing rows keep their value.
ALTER TABLE doc_number_formats    ALTER COLUMN id TYPE text USING id::text;
ALTER TABLE qups_pricing_profiles ALTER COLUMN id TYPE text USING id::text;
ALTER TABLE outbox_messages       ALTER COLUMN id TYPE text USING id::text;
ALTER TABLE hcl_entries           ALTER COLUMN id TYPE text USING id::text; -- repeat for each ledger prefix, e.g. stock_entries

-- Valuation layers also get a primary key and a required unit cost.
-- First fix rows that share an id or have a null unit_cost_amount.
ALTER TABLE val_cost_layers ALTER COLUMN id TYPE text USING id::text;
ALTER TABLE val_cost_layers ALTER COLUMN id SET NOT NULL;
ALTER TABLE val_cost_layers ADD PRIMARY KEY (id);
ALTER TABLE val_cost_layers ALTER COLUMN unit_cost_amount SET NOT NULL;
```

Ids the library generates (sessions, credentials, payment intents, files, comms messages) stay `uuid`; do not convert those.

---

## 5. Contributors — Changesets + peers

### 5.1 Version bumps on `0.x`

| You want | Changeset type | From `0.0.0` | From `0.1.0+` (pre-1.0) |
| --- | --- | --- | --- |
| Routine fix/feature | **`patch`** | `0.0.1` | `0.2.0`, `0.3.0`, … |
| First publish | **`minor`** | **`0.1.0`** | — |
| Intentional **1.0.0** | **`minor`** | `1.0.0` | **`1.0.0`** |

Never use **`minor`** on `0.1.x` unless you **want 1.0.0**.

### 5.1.1 One file per package (changelog hygiene)

Changesets copies **each file's body** into **every package** listed in that file's frontmatter. A ten-package changeset with one shared essay produces ten identical changelogs — avoid it.

| Do | Don't |
| --- | --- |
| One `.changeset/*.md` per bumped package | One file listing `@eristack/primitives/money`, `@eristack/business/qups`, … |
| Body = bullets for **that package only** | `### @eristack/foo` sections for other packages |
| `pnpm check --repo` before merge | Rely on review to catch mega-changelogs |

### 5.1.2 Branch sync after Version Packages on `main`

If your branch still has many `.changeset/*.md` files but **`main` already merged “Version packages”**, those files were **consumed** — delete them on merge and add **new** changesets only for commits **after** the release. Full steps: business-libs `CONTRIBUTING.md` § Releases.

### 5.2 Backseat peer policy (monorepo)

`.changeset/config.json`:

```json
"updateInternalDependencies": "patch",
"___experimentalUnsafeOptions_WILL_CHANGE_IN_PATCH": {
  "onlyUpdatePeerDependentsWhenOutOfRange": true
}
```

- Spine packages: `"@eristack/backseat": "^0.1.0"` in **peerDependencies**
- `"@eristack/backseat": "workspace:*"` in **devDependencies** only
- No `fixed` / `linked` groups

Pre-release `pnpm changeset status` may warn `0.0.0 vs ^0.1.0` until `@eristack/backseat@0.1.0` publishes — expected.

**Export integrity:** after `pnpm build`, run `pnpm check`. Spine `./backseat` packages import `@eristack/runtime/store/adapters` — not `@eristack/backseat` shims.

### 5.3 Documenting releases (contributors)

When shipping cross-package features:

1. Update **this file** (`knowledge/upgrading.md`) + site `docs/upgrading.md` with the full matrix — not eleven stubs.
2. Per-package `docs/backseat.md`: redirect + unique deltas only.
3. `@eristack/ai-knowledge#upgrading-eristack` skill — one source file.
4. `pnpm sync`.

---

## 6. Agent checklist (strict)

- [ ] Read **only this guide** for upgrade / Backseat integration scope
- [ ] `pnpm outdated '@eristack/*'` + relevant changelogs
- [ ] Bump `package.json` ranges; fix peers if using `/backseat`
- [ ] Load per-package skill **only** for production adapter edits
- [ ] Do **not** glob-read `**/docs/backseat.md` across the monorepo
