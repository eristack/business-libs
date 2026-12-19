# W11: the 19 unused /backseat subpaths
**Read first:** [`../README.md`](../README.md) and [`../directive.md`](../directive.md). Read-only on everything except your one output file. No installs, builds that write outside `dist/`, commits, or pushes. Label claims FACT or INFERENCE. Problems go under `## Blockers`. Do not read `archive/` or `packages/ai/ai-knowledge/src/generated/*`.
**Inputs:** `out-W7-mapping.yaml` (rows with status usage-gated), `out-W5-consumers.md`, `out-W3-backseat-cycle.md`.
**Output:** `stage-0/out-W11-backseat-drops.md`

## Task
For each `usage-gated` row with `tiga_used: no` (19) and also for the 8 with `yes`, one table row: package, subpath, dist size (KB, from `dist` if present, else say not built), who imports it inside the repo (other packages' src, `backseat/src/seeds`, `apps/`, docs, skills, recipes: list files), and whether removing it would break a build, a doc example, or a skill. Do not guess: use `rg`.
End with a **Recommendation** column: DROP (no importers), KEEP (importers), MERGE (move into one shared testing/backseat helper). Mark each as FACT-backed or INFERENCE.

## Acceptance
Rows total 27. Totals: KB droppable, count per recommendation.
