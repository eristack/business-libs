# Handover: reorg program (read this first)

**Branch:** `mikevar/dev` (local commits only; owner pushes). **Role split:** a planner (smart model) writes meticulous work orders; cheaper workers execute them. The planner reviews outputs against acceptance criteria and never trusts a worker's summary without spot-checking.

## Read order
1. `README.md` (rules binding every worker: Stage 0 read-only on code, one output file, no install/commit/push, label FACT/INFERENCE, problems go under `## Blockers`).
2. `directive.md` (the live plan; decision log §12 is D1 to D12).
3. `stage-0/report.md` (facts, risks), then the `stage-0/out-*` files on demand.

## Where we are
Stage 0 (recon) is **done**: W1-W9 all reviewed and folded into the directive. Nothing in `packages/` has been changed by the reorg yet.

Decisions in force (owner-approved or planner-decided, owner may override in a polish phase before execution):
- About 12 packages; every current package survives as a **subpath**. Consume by subpath only, no root barrel.
- Groups: primitives, business (incl. `opinion`), access, runtime (incl. backseat part A at `runtime/store`), comms, payments, files, ui, drizzle, registries (names unchanged), standalone (backseat part B, ai-knowledge, ai-ticket-generator, local-monorepo-versioning).
- Group graph must stay acyclic: primitives <- runtime <- access <- business <- drizzle, ui above (D10).
- Backseat: A kept (ports, drizzle, adapters, client, express, nest), B frozen dev tool (D12). Root's 56 names split in Stage 3.
- No shims; deprecate old names at cutover; one mapping table. No registry/CLI/second lockfile (parked, §7).
- Vendors: one package per responsibility, one subpath per vendor, prefer no SDK (§4.2a). Vendor drivers are tiny (about 15 KB for all of comms); size lives in adapters and `/backseat` subpaths.
- Do not touch `../tiga-sekawan-erp` (reference only).

Key artifact: `mapping.yaml` (265 rows old->new, statuses port/unchanged/usage-gated/planner-assigned-*). 19 `usage-gated` `/backseat` subpaths are not used by Tiga: drop candidates.

## Next steps (in order)
1. Stage 2 DONE (W10-W13, D13-D17). See migration-plan.md.
   - Final subpath names + resolve the `PLANNER-SPLIT` backseat root (Stage 3 naming).
   - Size budgets in `tooling/checks`; drop-or-keep decision for the 19 unused `/backseat` subpaths.
   - Peer lint: per-subpath peers; `react` peer accepted on roots if optional (D11).
   - `jwt-auth`: make `zod` optional or document; check if `jwt-auth` can drop its `data-grid` import from non-session paths (would decouple access from runtime).
2. Migration plan (Stage 4): build new group packages, keep old ones until final release, then `npm deprecate`.
3. Owner polish pass on business-level decisions, then execution.

## Independent cheap wins (not part of the reorg)
- Remove 5 unused backseat peers (abac, rbac, timestamp, data-grid, doc-transitions); needs a changeset for `@eristack/backseat`.
- Remove the unused `stripe` peer from `payment-manager`.
- Add `workflow_dispatch` to `.github/workflows/release.yml`; add a CONTRIBUTING note that green CI is not a release.

## Human-only
Push, trusted-publishing setup per package (about 12 after consolidation, plus bootstrap publish for new names), `npm deprecate` at cutover, GitHub issue for the percent bug, create `bug`/`enhancement` labels.

## Repo rules reminder
`pnpm check` green before done; `pnpm sync` after docs/skills/recipes edits; one package per changeset, `patch` on 0.x; commits `type(scope): message`; `pnpm install` only with full permissions; never read `archive/` or `packages/ai/ai-knowledge/src/generated/*`.

## Update (end of Stage 2)
W10-W13 reviewed and folded in: decisions D13-D17 in `directive.md`; `mapping.yaml` updated (backseat adapters -> `@eristack/backseat/modules/<pkg>`, 4 dropped). The execution plan is `migration-plan.md` (Steps 0-9). **Next action: owner polish pass, then Step 1 (cheap wins).** Do not start Step 5 before Steps 2-4.

Update: Step 4 split into 4a (non-breaking, before the final old release GATE) and 4b (breaking, after). Steps 1-4a ship as the last old-structure release, tagged `old-structure-final`.

## Update (Steps 1-4a done, 2026-12-19)
Done and committed on `mikevar/dev` (merged with main): S1 cheap wins, S2 tooling (peers/size/mapping checks), S3 jwt-auth `./session-grid` (additive), S4a deprecations (14 packages + backseat root). `pnpm check` green. Backseat adapters target renamed to `@eristack/backseat/modules/<pkg>`.
**Next: GATE (human).** Push the branch, PR to main, confirm npm token/trusted publishing, merge, merge the Version Packages PR, verify all publishes, tag `old-structure-final`. Only then Step 4b and Step 5 (breaking, new structure). Worker outputs: `stage-1/out-S*.md`. Open nit: W13 says 24 A names but its table has 23 (B4 annotated 23); verify before Step 5.

## Update (Steps 4b, 5, 6, 7 done, 2026-12-19)
Step 4b complete on `mikevar/reorg`: all 10 domain backseat adapters live in `@eristack/backseat/modules/*`; the store contract (part A) lives in `@eristack/runtime/store`; backseat's deprecated shim subpaths and part-A root re-exports are removed; no group package depends on `@eristack/backseat`; the group peer cycle is gone (baseline ratcheted). Step 5 groups exist. Step 6: old specifiers rewritten across docs, skills, recipes and app content from `mapping.yaml`. Step 7: see `stage-1/out-S7-tiga-dryrun.md` (1601 of 1793 Tiga specifiers map mechanically; backseat root needs a per-symbol codemod). `pnpm check` green. Waiver: `@eristack/business ./qups` size (41 KB of pure logic).
**Next (owner):** Step 8 release (changesets exist, push, PR, publish) and Step 9 cutover; decide the unmapped Tiga-only `@eristack/*` packages.
