---
title: ERP UI package stack
description: Canonical map for styled React in packages/ui/ — list pages, document shells, line grids, and domain inputs.
---

# ERP UI package stack

Canonical map for **styled React** in `packages/ui/` — list pages, document shells, line grids, and domain inputs. Headless domain math stays in `@eristack/business/qups`, `@eristack/runtime/data-grid`, `@eristack/ui/multitab`, etc.

Load: `@eristack/ai-knowledge#ui-package-stack` · Recipes: `erp-ui-design-system`, `erp-ui-shell`, `erp-list-and-doc-screens`

---

## Ship order (v0 → npm `0.1.x`)

| # | Package | Role | Site slug |
| --- | --- | --- | --- |
| 1 | `@eristack/ui/design-system` | Erista CSS tokens, Tailwind preset, `DensityProvider` | `design-system` |
| 2 | Headless fields | `@eristack/primitives/money/react/fields`, `@eristack/primitives/percent/react`, `@eristack/primitives/timestamp/react/fields` | (subpaths on primitives) |
| 3 | `@eristack/ui/form-ui` | `MoneyInput`, `PercentInput`, `TimestampWallInput`, `FormField` | `form-ui` |
| 4 | `@eristack/ui/list-shell` | List layout, toolbar, query state banner | `list-shell` |
| 5 | `@eristack/ui/filter-builder` | Filter chips + advanced sheet (data-grid JSON) | `filter-builder` |
| 5b | `@eristack/ui/feedback` | Busy lock + confirm→run sequence (app paints UI) | `feedback` |
| 6 | `@eristack/ui/line-grid` | QUPS line editor → `calculateLine` / `patchLine` | `line-grid` |
| 7 | `@eristack/ui/doc-shell` | Doc header, status slot, action bar | `doc-shell` |
| 8 | `@eristack/ui/policy-ui` | `Can`, `BusinessPolicyGate` (presentation; logic in rbac/pbac) | `policy-ui` |
| 9 | `@eristack/ui/master-detail` | List + detail split | `master-detail` |
| 10 | `@eristack/ui/command-palette` | Cmd+K navigation shell | `command-palette` |
| 11 | `@eristack/ui/spreadsheet-operator` | In-browser grid keyboard + active cell (not xlsx) | `spreadsheet-operator` |
| — | `@eristack/ui/multitab` | Tab workspace (already published) | `multitab` |
| — | App chrome | Compose in the **app** until a second consumer needs `@eristack/app-chrome` | — |

**Headless TanStack Form helpers** (`useMoneyField`, `createAmountOnlyFieldValidators`) ship on the primitive packages' `/react` subpaths (`@eristack/primitives/money/react`, …), not in `form-ui`; there is no separate form-kit package.

---

## Release train (consumers — no surprises)

| Fact | Action |
| --- | --- |
| Group package `@eristack/ui` at **`0.1.0`** (`.changeset/ui-initial.md`) | `pnpm add @eristack/ui@^0.1.0`; import by subpath (`@eristack/ui/form-ui`, …) |
| `@eristack/ui` **peers** spine libs only — no runtime `dependencies` on other `@eristack/*` | Run `pnpm check` in the monorepo; consumers use matching semver floors from `peerDependencies` |
| Former inter-UI npm peers are **internal** to the group | Relative imports in source; consumers still install one `@eristack/ui` |
| Headless field subpaths ship as **patch** on money / percent / timestamp | `useMoneyField` is on `@eristack/primitives/money/react/fields` (money `docs/react.md`). Styled inputs: `@eristack/ui/form-ui`. |
| Changelogs | `https://eristack.dev/{slug}/changelog` after publish |

Monorepo contributors: see `CONTRIBUTING.md` § Releases when rebasing onto a Version Packages merge — drop consumed changesets, keep **new** ones only.

---

## Integration (≤3 files)

1. This guide + `#ui-package-stack` skill.
2. One package `docs/getting-started.md` (e.g. `@eristack/ui/list-shell`).
3. § End-to-end wiring below — providers, list route, document route.

---

## End-to-end wiring (production path)

### 1. Tokens and density

```tsx
// app/root.css or layout — copy tokens.css or inject ERISTACK_CSS_VARS
import "@eristack/ui/design-system/tokens.css";

import { DensityProvider } from "@eristack/ui/design-system/react";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return <DensityProvider density="comfortable">{children}</DensityProvider>;
}
```

Tailwind: `presets: [tailwindPreset]` from `@eristack/ui/design-system`. Apps run **`shadcn add`** locally; design-system does **not** ship a full component fork.

### 2. List screen

```tsx
import { useDataGridList } from "@eristack/runtime/data-grid/react";
import { ListPageLayout, ListToolbar, QueryStateBanner } from "@eristack/ui/list-shell";
import { FilterChipBar } from "@eristack/ui/filter-builder";

const query = useDataGridList({ basePath: "/api/partners", columns });

<ListPageLayout
  toolbar={<ListToolbar leading={<h1>Partners</h1>} trailing={<NewButton />} />}
  banner={<QueryStateBanner isLoading={query.isLoading} isError={query.isError} />}
>
  <FilterChipBar>{/* chips from parseSearch / serialize */}</FilterChipBar>
  {/* Table: your shadcn/data table bound to query.data */}
</ListPageLayout>
```

Export CSV/XLSX at the **app** boundary via `@eristack/files/spreadsheet-render` — not inside list-shell.

### 3. Document with QUPS lines

```tsx
import { DocShell, DocHeader, DocActionBar } from "@eristack/ui/doc-shell";
import { LineGrid, useLineGridRecalc } from "@eristack/ui/line-grid";
import { BusinessPolicyGate } from "@eristack/ui/policy-ui";

<DocShell
  header={<DocHeader title={docNumber} badges={statusBadge} />}
  actions={
    <DocActionBar
      trailing={
        <BusinessPolicyGate policyId="invoice:post" allowed={canPost}>
          <button type="button">Post</button>
        </BusinessPolicyGate>
      }
    />
  }
>
  <LineGrid line={line} columns={cols} renderCell={renderLineCell} />
</DocShell>
```

Wire `allowed` from `@eristack/access/rbac/react` `useCan` and `@eristack/access/pbac/react` `useBusinessPolicy` when adapters are mounted.

### 4. Optional multitab + command palette

Wrap document routes with `@eristack/ui/multitab/react/tanstack`. Tab **identity** is the normalized pathname; in-document UI state (section tabs, filters, layout mode) belongs in TanStack Router **`search`** (`validateSearch` on job/invoice routes).

The adapter caches `location.search` on `MultitabState.searchByTabId`, restores it when activating a workspace tab (`navigateToTab`, `navigateToRoute`, MRU close), and persists it with `storageKey`. Use `navigateToRoute(path, { search })` or `OpenTabInput.search` when opening with explicit params — do not reimplement sessionStorage pathname caches in the app.

Register `useCommandPalette()` at app root; style dialog with Erista token classes.

---

## Peers and boundaries

| Package | Required peers (floors) | Optional |
| --- | --- | --- |
| design-system | `react`, `tailwindcss` | — |
| form-ui | `design-system@^0.1.0`, `money@^0.3.0`, `percent@^0.1.0`, `timestamp@^0.1.0` | — |
| list-shell | `design-system@^0.1.0`, `data-grid@^0.2.0`, `@tanstack/react-query@^5` | — |
| filter-builder | `data-grid@^0.2.0`, `form-ui@^0.1.0` | — |
| line-grid | `form-ui@^0.1.0`, `qups@^0.3.0`, `money@^0.3.0` | — |
| spreadsheet-operator | `react` (optional on core) | Keyboard / active-grid; **not** spreadsheet-render |
| doc-shell | `design-system@^0.1.0` | `multitab@^0.2.0` |
| policy-ui | — | `rbac@^0.2.0`, `pbac@^0.2.0` |
| master-detail | `list-shell@^0.1.0` | — |
| command-palette | `react` | design-system tokens in CSS |

- String-first: form state matches API (`MoneyJSON`, wall `YYYY-MM-DD`, QUPS line strings).
- QUPS math lives in `@eristack/business/qups` only — UI calls `patchLine` via `line-grid` hooks.

---

## Compose with existing spine

```text
design-system → form-ui → line-grid ─┐
spreadsheet-operator (keyboard scope; compose with line-grid)
data-grid/react → list-shell → filter-builder
doc-number/react, multitab → doc-shell
rbac/pbac react → policy-ui
```

| User ask | Load first |
| --- | --- |
| ERP list + filters | `#ui-package-stack` → `list-shell` getting-started + `#data-grid-core` |
| Invoice / job lines UI | `#document-lines-erp` + `line-grid` + `form-ui` |
| Spreadsheet keyboard / two grids on one page | `#spreadsheet-operator-core` — not `spreadsheet-render` |
| Permissions on buttons | `#rbac-core` / `#pbac-core` + `policy-ui` |

---

## CI gates (monorepo)

Before merge: `pnpm sync`, then `pnpm check`.

---

## Per-package docs

Each UI library has `packages/ui/<name>/docs/getting-started.md` — install line, peers, minimal example, production notes. Do not duplicate full API here; extend **this file** only for cross-package composition.

---

## ADR — spreadsheet keyboard vs line-grid embed

**Ship `@eristack/ui/spreadsheet-operator` as its own UI package** (headless `createSpreadsheetOperator` + `./react`). Do not embed the operator only inside `@eristack/ui/line-grid`.

- Cost-sheet dual grids, invoice pickers, and header strips need the same keymap without QUPS columns.
- `@eristack/ui/line-grid` composes the operator later; v0.1 documents the contract (`commit` → `patchLine`).
- Stay table-agnostic (descriptor + `(row, col)`). Native text cells first; Select implements `SpreadsheetCellEditor`.
- Name collision: `@eristack/files/spreadsheet-render` is **xlsx/csv export only**.
