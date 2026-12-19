# W11: unused `/backseat` subpaths

**FACT:** Scope = 27 `usage-gated` rows from `planning/reorg/stage-0/out-W7-mapping.yaml` (8 `tiga_used: yes`, 19 `no` per `out-W7-notes.md`). Dist sizes from `python3` walk of each package's `dist/<subpath>` when present. Importers from `rg -l '<specifier>'` at repo root with `-g '!node_modules' -g '!dist' -g '!planning/reorg/**' -g '!archive/**' -g '!packages/ai/ai-knowledge/src/generated/**`.

## Blockers

**FACT:** `out-W5-consumers.md` lists runtime imports under `packages/workshop/` and `packages/db/` for eight `tiga_used: yes` `/backseat` specifiers, but **FACT:** `Glob packages/workshop/**` and `Glob packages/db/**` in this workspace return no files at W11. `tiga_used` and KEEP (INFERENCE) rows for those eight `/backseat` entries cite W5 external-consumer evidence, not current-monorepo `rg` hits in `packages/*/src` or `apps/`.

## Table (27 rows)

| Package | Subpath | `tiga_used` | Dist size | Importers (by area) | Break build? | Break doc example? | Break skill? | Recommendation |
| --- | --- | --- | ---: | --- | :---: | :---: | :---: | --- |
| `@eristack/doc-number` | `./backseat` | yes | 136 KB | docs: `packages/ai/ai-knowledge/docs/upgrading.md`, `packages/ai/ai-knowledge/knowledge/upgrading.md`, `packages/capability/doc-number/docs/backseat.md`, `packages/capability/doc-number/docs/wiring-production.md` | no | yes | no | KEEP (INFERENCE) |
| `@eristack/doc-number` | `./backseat/store` | no | 23 KB | docs: `packages/ai/ai-knowledge/docs/upgrading.md`, `packages/ai/ai-knowledge/knowledge/upgrading.md`, `packages/capability/doc-number/docs/backseat.md` | no | yes | no | MERGE (INFERENCE) |
| `@eristack/financial-ledger` | `./backseat` | no | 38 KB | docs: `packages/capability/financial-ledger/docs/backseat.md` | no | yes | no | DROP (FACT) |
| `@eristack/financial-ledger` | `./backseat/store` | no | 13 KB | docs: `packages/capability/financial-ledger/docs/backseat.md` | no | yes | no | MERGE (INFERENCE) |
| `@eristack/qups` | `./backseat` | no | 232 KB | backseat/seeds: `packages/infrastructure/backseat/src/seeds/horizon-document-spine.ts`<br>docs: `packages/capability/qups/docs/backseat.md`<br>build-config: `packages/infrastructure/backseat/peer-stubs/qups-backseat.d.ts`, `packages/infrastructure/backseat/tsconfig.json`, `packages/infrastructure/backseat/tsup.config.ts` | yes | yes | no | KEEP (FACT) |
| `@eristack/qups` | `./backseat/store` | no | 78 KB | docs: `packages/capability/qups/docs/backseat.md` | no | yes | no | MERGE (INFERENCE) |
| `@eristack/stock-movement` | `./backseat` | no | 38 KB | docs: `packages/capability/stock-movement/docs/backseat.md` | no | yes | no | DROP (FACT) |
| `@eristack/stock-movement` | `./backseat/store` | no | 13 KB | docs: `packages/capability/stock-movement/docs/backseat.md` | no | yes | no | MERGE (INFERENCE) |
| `@eristack/valuations` | `./backseat` | no | 76 KB | docs: `packages/ai/ai-knowledge/docs/upgrading.md`, `packages/ai/ai-knowledge/knowledge/upgrading.md`, `packages/capability/valuations/docs/backseat.md` | no | yes | no | DROP (FACT) |
| `@eristack/valuations` | `./backseat/store` | no | 27 KB | docs: `packages/capability/valuations/docs/backseat.md` | no | yes | no | MERGE (INFERENCE) |
| `@eristack/abac` | `./backseat` | yes | 33 KB | docs: `packages/service/abac/docs/backseat.md` | no | yes | no | KEEP (INFERENCE) |
| `@eristack/abac` | `./backseat/store` | no | 16 KB | docs: `packages/service/abac/docs/backseat.md` | no | yes | no | MERGE (INFERENCE) |
| `@eristack/data-grid` | `./backseat` | yes | 206 KB | docs: `packages/ai/ai-knowledge/docs/backseat-then-backend.md`, `packages/ai/ai-knowledge/docs/document-lines-erp.md`, `packages/ai/ai-knowledge/docs/upgrading.md`, `packages/ai/ai-knowledge/knowledge/backseat-then-backend.md`, `packages/ai/ai-knowledge/knowledge/document-lines-erp.md`, `packages/ai/ai-knowledge/knowledge/upgrading.md`, `packages/service/data-grid/docs/backseat.md`, `packages/service/data-grid/docs/getting-started.md`, `packages/service/data-grid/docs/wiring-production.md`<br>skills: `packages/service/data-grid/skills/data-grid-core/SKILL.md` | no | yes | yes | KEEP (INFERENCE) |
| `@eristack/data-grid` | `./backseat/store` | no | 98 KB | docs: `packages/service/data-grid/docs/backseat.md` | no | yes | no | MERGE (INFERENCE) |
| `@eristack/epoch` | `./backseat` | yes | 48 KB | backseat/seeds: `packages/infrastructure/backseat/src/seeds/horizon-document-spine.ts`<br>docs: `packages/service/epoch/docs/backseat.md`, `packages/service/epoch/docs/getting-started.md`, `packages/service/epoch/docs/index.md`<br>skills: `packages/service/epoch/skills/epoch-adapters/SKILL.md`<br>build-config: `packages/infrastructure/backseat/peer-stubs/epoch-backseat.d.ts`, `packages/infrastructure/backseat/tsconfig.json`, `packages/infrastructure/backseat/tsup.config.ts` | yes | yes | yes | KEEP (FACT) |
| `@eristack/epoch` | `./backseat/store` | no | 14 KB | docs: `packages/service/epoch/docs/backseat.md`, `packages/service/epoch/docs/getting-started.md`<br>skills: `packages/service/epoch/skills/epoch-adapters/SKILL.md` | no | yes | yes | MERGE (INFERENCE) |
| `@eristack/file-manager` | `./backseat` | yes | 148 KB | docs: `packages/service/file-manager/CHANGELOG.md`, `packages/service/file-manager/docs/backseat.md`, `packages/service/file-manager/docs/getting-started.md`, `packages/service/file-manager/docs/index.md`, `packages/service/file-manager/docs/wiring-production.md`, `packages/service/payment-manager/docs/backseat.md`<br>skills: `packages/service/file-manager/skills/file-manager-adapters/SKILL.md`, `packages/service/file-manager/skills/file-manager-core/SKILL.md` | no | yes | yes | KEEP (INFERENCE) |
| `@eristack/file-manager` | `./backseat/store` | no | 57 KB | docs: `packages/service/file-manager/CHANGELOG.md`, `packages/service/file-manager/docs/backseat.md`, `packages/service/file-manager/docs/index.md` | no | yes | no | MERGE (INFERENCE) |
| `@eristack/hash-chained-ledger` | `./backseat` | no | 81 KB | packages/src: `packages/capability/financial-ledger/src/backseat/index.ts`, `packages/capability/financial-ledger/src/backseat/register.ts`, `packages/capability/financial-ledger/src/backseat/store/index.ts`, `packages/capability/stock-movement/src/backseat/index.ts`, `packages/capability/stock-movement/src/backseat/register.ts`, `packages/capability/stock-movement/src/backseat/store/index.ts`, `packages/capability/valuations/src/backseat/index.ts`, `packages/capability/valuations/src/backseat/register.ts`, `packages/capability/valuations/src/backseat/store/index.ts`<br>docs: `packages/service/hash-chained-ledger/docs/backseat.md`<br>build-config: `packages/capability/financial-ledger/tsup.config.ts`, `packages/capability/stock-movement/tsup.config.ts`, `packages/capability/valuations/tsup.config.ts` | yes | yes | no | KEEP (FACT) |
| `@eristack/hash-chained-ledger` | `./backseat/store` | no | 14 KB | docs: `packages/service/hash-chained-ledger/docs/backseat.md` | no | yes | no | MERGE (INFERENCE) |
| `@eristack/jwt-auth` | `./backseat` | yes | 98 KB | backseat/seeds: `packages/infrastructure/backseat/src/seeds/horizon-document-spine.ts`<br>docs: `packages/ai/ai-knowledge/docs/backseat-then-backend.md`, `packages/ai/ai-knowledge/docs/upgrading.md`, `packages/ai/ai-knowledge/knowledge/backseat-then-backend.md`, `packages/ai/ai-knowledge/knowledge/upgrading.md`, `packages/service/file-manager/docs/backseat.md`, `packages/service/jwt-auth/docs/backseat.md`, `packages/service/jwt-auth/docs/dual-target.md`, `packages/service/jwt-auth/docs/wiring-production.md`<br>build-config: `packages/infrastructure/backseat/peer-stubs/jwt-auth-backseat.d.ts`, `packages/infrastructure/backseat/tsconfig.json`, `packages/infrastructure/backseat/tsup.config.ts` | yes | yes | no | KEEP (FACT) |
| `@eristack/jwt-auth` | `./backseat/store` | no | 27 KB | docs: `packages/ai/ai-knowledge/docs/upgrading.md`, `packages/ai/ai-knowledge/knowledge/upgrading.md`, `packages/service/jwt-auth/docs/backseat.md` | no | yes | no | MERGE (INFERENCE) |
| `@eristack/payment-manager` | `./backseat` | no | 94 KB | docs: `packages/service/payment-manager/docs/backseat.md`, `packages/service/payment-manager/docs/index.md`<br>skills: `packages/service/payment-manager/skills/payment-manager-adapters/SKILL.md` | no | yes | yes | DROP (FACT) |
| `@eristack/pbac` | `./backseat` | yes | 33 KB | backseat/seeds: `packages/infrastructure/backseat/src/seeds/horizon-document-spine.ts`<br>docs: `packages/service/pbac/docs/backseat.md`<br>build-config: `packages/infrastructure/backseat/peer-stubs/pbac-backseat.d.ts`, `packages/infrastructure/backseat/tsconfig.json`, `packages/infrastructure/backseat/tsup.config.ts` | yes | yes | no | KEEP (FACT) |
| `@eristack/pbac` | `./backseat/store` | no | 16 KB | docs: `packages/service/pbac/docs/backseat.md` | no | yes | no | MERGE (INFERENCE) |
| `@eristack/rbac` | `./backseat` | yes | 57 KB | docs: `packages/service/rbac/docs/backseat.md` | no | yes | no | KEEP (INFERENCE) |
| `@eristack/rbac` | `./backseat/store` | no | 20 KB | docs: `packages/service/rbac/docs/backseat.md` | no | yes | no | MERGE (INFERENCE) |

## Totals

| Metric | Value | Basis |
| --- | ---: | --- |
| Rows | 27 | **FACT** — `out-W7-notes.md` `usage-gated` count |
| DROP | 4 | **FACT** — recommendation column above |
| KEEP | 10 | **FACT** — recommendation column above |
| MERGE | 13 | **FACT** — recommendation column above |
| KB droppable (DROP rows with built `dist`) | 246 | **FACT** — sum of Dist size for DROP rows where dist present |
| KB all built subpaths (reference) | 1734 | **FACT** — sum of Dist size column (27 rows; all `dist/<subpath>` present in workspace; W7 has no `payment-manager` `./backseat/store` row) |

## Notes

**FACT:** `payment-manager` exports `./backseat` only (`packages/service/payment-manager/package.json`); no `usage-gated` `./backseat/store` row in W7.

**FACT:** Runtime `/backseat` imports in this repo (excl. planning) are `packages/infrastructure/backseat/src/seeds/horizon-document-spine.ts` → `@eristack/pbac/backseat`, `@eristack/epoch/backseat`, `@eristack/qups/backseat`, `@eristack/jwt-auth/backseat`; and `packages/capability/{financial-ledger,stock-movement,valuations}/src/backseat/**` → `@eristack/hash-chained-ledger/backseat` (`rg '@eristack/.*/backseat' packages --glob '*.ts'`).

**INFERENCE:** MERGE on `./backseat/store` rows marks duplicated IndexedDB store factories documented per package but without non-doc TypeScript importers in this workspace; consolidate into one shared Horizon-A store helper rather than 13 separate exports.
