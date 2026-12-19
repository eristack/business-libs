# W9 — Peer matrix per proposed group

**FACT:** Input `planning/reorg/stage-0/out-W1-inventory.md`; peer/subpath details from each member `packages/<layer>/<name>/package.json` (glob `packages/*/*/package.json`, 70 files). **FACT:** `dist KB` / subpath counts summed from W1 inventory table cells.

## primitives (18 packages, 33 subpaths, 4596 KB dist, 6 external peers)

### External peers table

| external peer | member packages | optional in all? |
| --- | --- | --- |
| `@nestjs/common` | money, timestamp | yes |
| `@tanstack/react-form` | money, timestamp | yes |
| `drizzle-orm` | entity-id, money, timestamp | yes |
| `express` | money, payment-instrument, timestamp | yes |
| `react` | money, percent, timestamp | yes |
| `zod` | address, business-calendar, currency-pair, dimension, email-address, entity-id, fiscal-calendar, fraction, geo, money, payment-instrument, percent, person, phone, timestamp, uom | yes |

### Intra-group @eristack peers (disappear)

- currency-pair -> money — **FACT:** `packages/primitive/currency-pair/package.json` `peerDependencies["@eristack/money"]`
- fiscal-calendar -> timestamp — **FACT:** `packages/primitive/fiscal-calendar/package.json` `peerDependencies["@eristack/timestamp"]`

### Cross-group @eristack peers

(none)

## business (9 packages, 30 subpaths, 3964 KB dist, 8 external peers)

### External peers table

| external peer | member packages | optional in all? |
| --- | --- | --- |
| `@nestjs/common` | doc-number | yes |
| `@nestjs/core` | doc-number | yes |
| `@tanstack/react-form` | doc-number | yes |
| `@tanstack/react-query` | doc-number | yes |
| `drizzle-orm` | doc-number, financial-ledger, hash-chained-ledger, qups, stock-movement, valuations | yes |
| `express` | doc-number | yes |
| `react` | doc-number | yes |
| `zod` | doc-number | yes |

### Intra-group @eristack peers (disappear)

- financial-ledger -> hash-chained-ledger — **FACT:** `packages/capability/financial-ledger/package.json`
- stock-movement -> hash-chained-ledger — **FACT:** `packages/capability/stock-movement/package.json`
- valuations -> hash-chained-ledger — **FACT:** `packages/capability/valuations/package.json`

### Cross-group @eristack peers

- business -> access (doc-transitions -> pbac)
- business -> primitives (doc-number -> entity-id)
- business -> primitives (doc-number -> timestamp)
- business -> primitives (financial-ledger -> money)
- business -> primitives (hash-chained-ledger -> entity-id)
- business -> primitives (qups -> entity-id)
- business -> primitives (qups -> money)
- business -> primitives (rounding-policy -> money)
- business -> primitives (tax -> money)
- business -> primitives (valuations -> entity-id)
- business -> primitives (valuations -> money)
- business -> runtime (doc-number -> data-grid)
- business -> standalone (doc-number -> backseat, optional)
- business -> standalone (financial-ledger -> backseat, optional)
- business -> standalone (hash-chained-ledger -> backseat, optional)
- business -> standalone (qups -> backseat, optional)
- business -> standalone (stock-movement -> backseat, optional)
- business -> standalone (valuations -> backseat, optional)

## access (6 packages, 37 subpaths, 3428 KB dist, 8 external peers)

### External peers table

| external peer | member packages | optional in all? |
| --- | --- | --- |
| `@nestjs/common` | abac, jwt-auth, pbac, rbac | yes |
| `@nestjs/core` | abac, jwt-auth, pbac, rbac | yes |
| `@tanstack/react-form` | jwt-auth | yes |
| `@tanstack/react-query` | jwt-auth | yes |
| `drizzle-orm` | jwt-auth, oauth, rbac | yes |
| `express` | abac, jwt-auth, oauth, pbac, rbac | yes |
| `react` | abac, jwt-auth, pbac, rbac | yes |
| `zod` | jwt-auth, oauth | no — **FACT:** `jwt-auth` peers `zod` without `peerDependenciesMeta.optional` (`packages/service/jwt-auth/package.json`) |

### Intra-group @eristack peers (disappear)

(none)

### Cross-group @eristack peers

- access -> primitives (jwt-auth -> entity-id)
- access -> runtime (jwt-auth -> data-grid)
- access -> standalone (abac -> backseat, optional)
- access -> standalone (jwt-auth -> backseat, optional)
- access -> standalone (pbac -> backseat, optional)
- access -> standalone (rbac -> backseat, optional)

## runtime (10 packages, 37 subpaths, 3168 KB dist, 9 external peers)

### External peers table

| external peer | member packages | optional in all? |
| --- | --- | --- |
| `@nestjs/common` | data-grid, epoch, health, idempotency, logger, opinion, rest | yes |
| `@nestjs/core` | data-grid, epoch | yes |
| `@tanstack/react-form` | data-grid | yes |
| `@tanstack/react-query` | data-grid, epoch | yes |
| `drizzle-orm` | data-grid, epoch, idempotency, outbox | yes |
| `express` | data-grid, epoch, health, idempotency, logger, opinion, rest, vercel-adapters | yes |
| `react` | data-grid, epoch | yes |
| `rxjs` | idempotency, logger | yes |
| `zod` | data-grid, epoch, idempotency | yes |

### Intra-group @eristack peers (disappear)

- opinion -> rest — **FACT:** `packages/service/opinion/package.json` `peerDependencies["@eristack/rest"]`

### Cross-group @eristack peers

- runtime -> access (opinion -> pbac)
- runtime -> primitives (data-grid -> money)
- runtime -> primitives (data-grid -> timestamp, optional)
- runtime -> primitives (outbox -> entity-id)
- runtime -> standalone (data-grid -> backseat, optional)
- runtime -> standalone (epoch -> backseat, optional)

## comms (2 packages, 13 subpaths, 808 KB dist, 3 external peers)

### External peers table

| external peer | member packages | optional in all? |
| --- | --- | --- |
| `drizzle-orm` | comms | yes |
| `express` | comms | yes |
| `zod` | comms | yes |

### Intra-group @eristack peers (disappear)

(none)

### Cross-group @eristack peers

- comms -> primitives (comms -> entity-id)

## payments (1 packages, 11 subpaths, 852 KB dist, 8 external peers)

### External peers table

| external peer | member packages | optional in all? |
| --- | --- | --- |
| `@nestjs/common` | payment-manager | yes |
| `@nestjs/core` | payment-manager | yes |
| `@tanstack/react-query` | payment-manager | yes |
| `drizzle-orm` | payment-manager | yes |
| `express` | payment-manager | yes |
| `react` | payment-manager | yes |
| `stripe` | payment-manager | yes |
| `zod` | payment-manager | yes |

### Intra-group @eristack peers (disappear)

(none)

### Cross-group @eristack peers

- payments -> primitives (payment-manager -> entity-id)
- payments -> primitives (payment-manager -> money)
- payments -> standalone (payment-manager -> backseat, optional)

## files (3 packages, 11 subpaths, 1064 KB dist, 9 external peers)

### External peers table

| external peer | member packages | optional in all? |
| --- | --- | --- |
| `@aws-sdk/client-s3` | file-manager | yes |
| `@aws-sdk/s3-request-presigner` | file-manager | yes |
| `@nestjs/common` | file-manager | yes |
| `@nestjs/core` | file-manager | yes |
| `@tanstack/react-query` | file-manager | yes |
| `drizzle-orm` | file-manager | yes |
| `express` | file-manager | yes |
| `react` | file-manager | yes |
| `zod` | file-manager | yes |

### Intra-group @eristack peers (disappear)

(none) — **FACT:** `pdf-render`, `spreadsheet-render` declare no `@eristack/*` peers (`packages/service/pdf-render/package.json`, `packages/service/spreadsheet-render/package.json`).

### Cross-group @eristack peers

- files -> primitives (file-manager -> entity-id)
- files -> standalone (file-manager -> backseat, optional)

## ui (12 packages, 6 subpaths, 1376 KB dist, 4 external peers)

### External peers table

| external peer | member packages | optional in all? |
| --- | --- | --- |
| `@tanstack/react-query` | list-shell | no — **FACT:** `packages/ui/list-shell/package.json` (no `peerDependenciesMeta` optional entry for `@tanstack/react-query`) |
| `@tanstack/react-router` | multitab | yes |
| `react` | command-palette, design-system, doc-shell, feedback, filter-builder, form-ui, line-grid, list-shell, master-detail, multitab, policy-ui, spreadsheet-operator | no — **FACT:** optional `react` on design-system, multitab, policy-ui, spreadsheet-operator (see P-b) |
| `tailwindcss` | design-system | yes |

### Intra-group @eristack peers (disappear)

- form-ui -> design-system — **FACT:** `packages/ui/form-ui/package.json`
- line-grid -> form-ui — **FACT:** `packages/ui/line-grid/package.json`
- list-shell -> design-system — **FACT:** `packages/ui/list-shell/package.json`
- filter-builder -> form-ui — **FACT:** `packages/ui/filter-builder/package.json`
- doc-shell -> design-system — **FACT:** `packages/ui/doc-shell/package.json`
- doc-shell -> multitab (optional) — **FACT:** `packages/ui/doc-shell/package.json` `peerDependenciesMeta["@eristack/multitab"].optional`
- master-detail -> list-shell — **FACT:** `packages/ui/master-detail/package.json`

### Cross-group @eristack peers

- ui -> access (policy-ui -> pbac, optional; policy-ui -> rbac, optional)
- ui -> business (line-grid -> qups)
- ui -> primitives (form-ui -> money; form-ui -> percent; form-ui -> timestamp; line-grid -> money)
- ui -> runtime (filter-builder -> data-grid; list-shell -> data-grid)

## drizzle (2 packages, 1 subpaths, 208 KB dist, 3 external peers)

### External peers table

| external peer | member packages | optional in all? |
| --- | --- | --- |
| `better-sqlite3` | drizzle | yes |
| `drizzle-orm` | drizzle | no — **FACT:** `packages/infrastructure/drizzle/package.json` (`drizzle-orm` required peer) |
| `pg` | drizzle | yes |

### Intra-group @eristack peers (disappear)

(none) — **FACT:** `drizzle-kit-helpers` has no `peerDependencies`.

### Cross-group @eristack peers

- drizzle -> access (drizzle -> jwt-auth; drizzle -> rbac)
- drizzle -> business (drizzle -> doc-number)
- drizzle -> primitives (drizzle -> entity-id)
- drizzle -> runtime (drizzle -> epoch)
- drizzle -> standalone (drizzle -> backseat, optional)

## registries (3 packages — per dataset, not unioned)

### iso-3166 (1 package, 1 subpath, 192 KB dist, 1 external peer)

#### External peers table

| external peer | member packages | optional in all? |
| --- | --- | --- |
| `zod` | iso-3166 | yes — **FACT:** `packages/registries/iso-3166/package.json` |

#### Intra-group @eristack peers (disappear)

(none)

#### Cross-group @eristack peers

(none)

### unlocode (1 package, 1 subpath, 108 KB dist, 1 external peer)

#### External peers table

| external peer | member packages | optional in all? |
| --- | --- | --- |
| `zod` | unlocode | yes — **FACT:** `packages/registries/unlocode/package.json` |

#### Intra-group @eristack peers (disappear)

- unlocode -> iso-3166 — **FACT:** `packages/registries/unlocode/package.json` `peerDependencies["@eristack/iso-3166"]`

#### Cross-group @eristack peers

(none)

### id-wilayah (1 package, 2 subpaths, 1012 KB dist, 1 external peer)

#### External peers table

| external peer | member packages | optional in all? |
| --- | --- | --- |
| `zod` | id-wilayah | yes — **FACT:** `packages/registries/id-wilayah/package.json` |

#### Intra-group @eristack peers (disappear)

(none)

#### Cross-group @eristack peers

(none)

## standalone (4 packages, 12 subpaths, 2788 KB dist, 6 external peers)

### External peers table

| external peer | member packages | optional in all? |
| --- | --- | --- |
| `@nestjs/common` | backseat | yes |
| `@tanstack/react-query` | backseat | yes |
| `drizzle-orm` | backseat | yes |
| `express` | backseat | yes |
| `react` | backseat | yes |
| `zod` | backseat | yes |

### Intra-group @eristack peers (disappear)

(none) — **FACT:** `ai-knowledge`, `ai-ticket-generator`, `local-monorepo-versioning` have no `@eristack/*` peers in `package.json`.

### Cross-group @eristack peers

- standalone -> access (backseat -> abac, optional; backseat -> jwt-auth, optional; backseat -> pbac, optional; backseat -> rbac, optional)
- standalone -> business (backseat -> doc-transitions, optional; backseat -> qups, optional)
- standalone -> primitives (backseat -> entity-id; backseat -> timestamp, optional)
- standalone -> runtime (backseat -> data-grid, optional; backseat -> epoch, optional)

## Cross-group graph and cycles

**FACT:** Directed edges between groups (ignore optional flag; edge exists if any member pair declares the peer):

| from | to | example member pair |
| --- | --- | --- |
| access | primitives | jwt-auth -> entity-id |
| access | runtime | jwt-auth -> data-grid |
| access | standalone | rbac -> backseat |
| business | access | doc-transitions -> pbac |
| business | primitives | qups -> money |
| business | runtime | doc-number -> data-grid |
| business | standalone | qups -> backseat |
| comms | primitives | comms -> entity-id |
| drizzle | access | drizzle -> rbac |
| drizzle | business | drizzle -> doc-number |
| drizzle | primitives | drizzle -> entity-id |
| drizzle | runtime | drizzle -> epoch |
| drizzle | standalone | drizzle -> backseat |
| files | primitives | file-manager -> entity-id |
| files | standalone | file-manager -> backseat |
| payments | primitives | payment-manager -> money |
| payments | standalone | payment-manager -> backseat |
| runtime | access | opinion -> pbac |
| runtime | primitives | outbox -> entity-id |
| runtime | standalone | epoch -> backseat |
| standalone | access | backseat -> jwt-auth |
| standalone | business | backseat -> qups |
| standalone | primitives | backseat -> entity-id |
| standalone | runtime | backseat -> data-grid |
| ui | access | policy-ui -> rbac |
| ui | business | line-grid -> qups |
| ui | primitives | form-ui -> money |
| ui | runtime | list-shell -> data-grid |

**FACT:** Group-level cycle present: `runtime` -> `access` (`opinion` -> `pbac`) -> `runtime` (`jwt-auth` -> `data-grid`) -> `runtime`.

**INFERENCE:** Additional cycles appear when including `standalone` (e.g. `runtime` -> `standalone` -> `access` -> `runtime`).

## Rule checks (P-a..P-d)

### P-a — `react` peer only via `./react` / `./react/*`, not `.`

| group | pass? | evidence |
| --- | --- | --- |
| primitives | no | `money`, `percent`, `timestamp` peer `react` and export `"."` alongside `./react` — `packages/primitive/money/package.json`, `packages/primitive/percent/package.json`, `packages/primitive/timestamp/package.json` |
| business | no | `doc-number` peers `react`, exports `"."` and `./react` — `packages/capability/doc-number/package.json` |
| access | no | `rbac`, `abac`, `pbac`, `jwt-auth` peer `react`, exports `"."` and `./react` — e.g. `packages/service/rbac/package.json`, `packages/service/jwt-auth/package.json` |
| runtime | no | `epoch`, `data-grid` peer `react`, exports `"."` and `./react` — `packages/service/epoch/package.json`, `packages/service/data-grid/package.json` |

### P-b — all `ui` members peer `react` non-optionally

| pass? | evidence |
| --- | --- |
| no | `design-system`: `peerDependenciesMeta.react.optional: true` — `packages/ui/design-system/package.json`; `multitab`: optional — `packages/ui/multitab/package.json`; `policy-ui`: optional — `packages/ui/policy-ui/package.json`; `spreadsheet-operator`: optional — `packages/ui/spreadsheet-operator/package.json`. **FACT:** the other eight `ui` members declare required `react` peers (no optional meta). |

### P-c — non-optional server library peer in a group that also has browser-oriented subpaths

| violations? | evidence |
| --- | --- |
| no | **FACT:** In groups where exports include `./react` or `./client` (`money`, `doc-number`, `jwt-auth`, `data-grid`, etc.), no member has a **non-optional** `express` / `@nestjs/*` / `drizzle-orm` / `pg` peer — server peers are marked optional via `peerDependenciesMeta` where those subpaths coexist (spot-checked `packages/primitive/money/package.json`, `packages/capability/doc-number/package.json`, `packages/service/jwt-auth/package.json`, `packages/service/data-grid/package.json`). **FACT:** `drizzle` group requires `drizzle-orm` without optional meta but has no `./react`/`./client` export — `packages/infrastructure/drizzle/package.json`. |

### P-d — `zod` optional in every member that peers it

| pass? | evidence |
| --- | --- |
| no | **Exception:** `jwt-auth` — `packages/service/jwt-auth/package.json` peers `zod` without `peerDependenciesMeta.zod.optional`. **FACT:** all other members that peer `zod` mark it optional (including `oauth` in `access` — `packages/service/oauth/package.json`). |

## Placement flags

Consolidation would inherit the **union** of peers per group; members below add peers the rest of the group do not declare:

| group | peer forced on union | declared only by | evidence |
| --- | --- | --- | --- |
| primitives | `react`, `express`, `drizzle-orm`, `@nestjs/common`, `@tanstack/react-form` | money, percent, timestamp (not checksum, contact, person, …) | W1 peer rows; `packages/primitive/checksum/package.json` has no peers |
| business | `react`, `express`, `@nestjs/*`, `@tanstack/react-form`, `@tanstack/react-query` | doc-number only | `packages/capability/tax/package.json` peers only `@eristack/money` |
| access | `react`, `express`, `@nestjs/*`, `drizzle-orm` | rbac, abac, pbac, jwt-auth — not `api-key`, `oauth` alone | `packages/service/api-key/package.json` has no peers |
| runtime | `drizzle-orm`, `express`, `@nestjs/common`, `rxjs`, `zod` | subsets (e.g. `rate-limit` / `vercel-adapters` declare none) | `packages/service/rate-limit/package.json`, `packages/infrastructure/vercel-adapters/package.json` |
| comms | `drizzle-orm`, `express`, `zod` | comms only — not email-template | `packages/service/email-template/package.json` |
| files | full file-manager adapter stack | file-manager only — not pdf-render / spreadsheet-render | `packages/service/pdf-render/package.json` |
| ui | `@tanstack/react-query` | list-shell only | `packages/ui/list-shell/package.json` |
| ui | `@tanstack/react-router` | multitab only | `packages/ui/multitab/package.json` |
| ui | `tailwindcss` | design-system only | `packages/ui/design-system/package.json` |
| drizzle | `drizzle-orm`, `pg`, `better-sqlite3` | drizzle only — not drizzle-kit-helpers | `packages/infrastructure/drizzle-kit-helpers/package.json` |
| standalone | backseat’s six external peers | backseat only — not ai-knowledge, ai-ticket-generator, local-monorepo-versioning | W1 inventory |

**INFERENCE:** `doc-number` in `business` peers `runtime`’s `data-grid` and `standalone`’s `backseat`, pulling those cross-group edges into any consumer of the consolidated business package API surface.

## Blockers

(none)

## Member count check

**FACT:** Group member counts from W9 order table sum to 70 (18 + 9 + 6 + 10 + 2 + 1 + 3 + 12 + 2 + 3 + 4 = 70).

## git status --short

```
?? planning/reorg/stage-0/out-W9-peer-matrix.md
```