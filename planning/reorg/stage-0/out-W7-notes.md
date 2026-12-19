# W7 mapping notes

**FACT:** Entry rows derived mechanically from `out-W6a-exports.md` (118 subpaths) and `out-W6b-exports.md` (147 subpaths) per `W7-mapping.md` rules; group membership from `W9-peer-matrix.md`; `tiga_used` from specifier rows in `out-W5-consumers.md` § imports table.

## Counts

| Metric | Value |
| --- | ---: |
| W6a `package + subpath` rows | 118 |
| W6b `package + subpath` rows | 147 |
| **Total mapping entries** | **265** |

### Per status

| status | count |
| --- | ---: |
| port | 213 |
| unchanged | 13 |
| usage-gated | 27 |
| PLANNER-DECIDE | 12 |

### `usage-gated` — `tiga_used`

| tiga_used | count |
| --- | ---: |
| yes | 8 |
| no | 19 |

**FACT:** `tiga_used: yes` only where `out-W5-consumers.md` imports table lists the exact old specifier (`@eristack/<pkg>/backseat` or `/backseat/store`): `@eristack/abac/backseat`, `@eristack/data-grid/backseat`, `@eristack/doc-number/backseat`, `@eristack/epoch/backseat`, `@eristack/file-manager/backseat`, `@eristack/jwt-auth/backseat`, `@eristack/pbac/backseat`, `@eristack/rbac/backseat`.

### Per target group (from `new` path segment after `@eristack/`, or W9 group for `unchanged` / `PLANNER-DECIDE` rows)

| group | entries |
| --- | ---: |
| primitives | 51 |
| business | 39 |
| access | 43 |
| runtime | 47 |
| comms | 15 |
| payments | 12 |
| files | 14 |
| ui | 18 |
| drizzle | 3 |
| registries | 7 |
| standalone | 16 |

## Oddities

Rule 6 — subpaths that do not fit the common `./react` / `./drizzle` adapter pattern; mapped literally per rule 2 (or `unchanged` exceptions).

| package | subpath | old specifier | new specifier |
| --- | --- | --- | --- |
| `@eristack/design-system` | `./tokens.css` | `@eristack/design-system/tokens.css` | `@eristack/ui/design-system/tokens.css` |
| `@eristack/id-wilayah` | `./bundled` | `@eristack/id-wilayah/bundled` | `@eristack/id-wilayah/bundled` |
| `@eristack/local-monorepo-versioning` | `./node` | `@eristack/local-monorepo-versioning/node` | `@eristack/local-monorepo-versioning/node` |
| `@eristack/money` | `./react/fields` | `@eristack/money/react/fields` | `@eristack/primitives/money/react/fields` |
| `@eristack/multitab` | `./react/tanstack` | `@eristack/multitab/react/tanstack` | `@eristack/ui/multitab/react/tanstack` |
| `@eristack/timestamp` | `./react/fields` | `@eristack/timestamp/react/fields` | `@eristack/primitives/timestamp/react/fields` |

## Collisions

**FACT:** No two distinct `old` specifiers share the same `new` specifier (265 unique `old`, 265 unique `new` for ported rows; `unchanged` / `PLANNER-DECIDE` rows map `old` === `new`).

None.

## Coverage

**FACT:** W6a + W6b together list 70 distinct package short names (`out-W6a-exports.md` § Totals: 38 packages; `out-W6b-exports.md` § Totals: 32 packages; union = 70 per `W9-peer-matrix.md` acceptance).

All 70 old package names appear at least once in `out-W7-mapping.yaml`:

`abac`, `address`, `ai-knowledge`, `ai-ticket-generator`, `api-key`, `backseat`, `business-calendar`, `checksum`, `command-palette`, `comms`, `contact`, `currency-pair`, `data-grid`, `design-system`, `dimension`, `doc-number`, `doc-shell`, `doc-transitions`, `drizzle`, `drizzle-kit-helpers`, `email-address`, `email-template`, `entity-id`, `epoch`, `feedback`, `file-manager`, `filter-builder`, `financial-ledger`, `fiscal-calendar`, `form-ui`, `fraction`, `geo`, `hash-chained-ledger`, `health`, `id-wilayah`, `idempotency`, `iso-3166`, `jwt-auth`, `line-grid`, `list-shell`, `local-monorepo-versioning`, `logger`, `master-detail`, `money`, `multitab`, `oauth`, `opinion`, `outbox`, `payment-instrument`, `payment-manager`, `pbac`, `pdf-render`, `percent`, `person`, `phone`, `policy-ui`, `qups`, `rate-limit`, `rbac`, `rest`, `rounding-policy`, `spreadsheet-operator`, `spreadsheet-render`, `stock-movement`, `tax`, `timestamp`, `unlocode`, `uom`, `valuations`, `vercel-adapters`.

Missing: none.