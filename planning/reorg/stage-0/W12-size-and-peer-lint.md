# W12: size budgets and peer lint design
**Read first:** [`../README.md`](../README.md) and [`../directive.md`](../directive.md). Read-only on everything except your one output file. No installs, builds that write outside `dist/`, commits, or pushes. Label claims FACT or INFERENCE. Problems go under `## Blockers`. Do not read `archive/` or `packages/ai/ai-knowledge/src/generated/*`.
**Inputs:** `out-W1-inventory.md`, `out-W6a-exports.md`, `out-W6b-exports.md`, `out-W7-mapping.yaml`, `out-W9-peer-matrix.md`, and the existing code in `tooling/checks` (read it).
**Output:** `stage-0/out-W12-budgets-lint.md`

## Task
1. Describe how `tooling/checks` is structured (files, how a check is registered, input data it reads). FACT.
2. Projected size per new group package: sum current dist KB of members by group (use W1), and per-subpath size where W6 gives it. Table.
3. Propose a per-subpath size budget rule (e.g. max KB per entry, ESM) with numbers justified by the current distribution (median, p90, max). INFERENCE; give 2 options.
4. Spec a peer lint: rules (a) a subpath may only import peers declared in the package, (b) every peer used by only some subpaths must be optional, (c) group graph acyclic using the group table in W9, (d) `react` peer must be optional. For each rule: inputs, algorithm in 5 lines, failure message, and how many violations exist today (count using W9 data).
5. Estimate effort (S/M/L) for adding these to `tooling/checks`.

## Acceptance
All four rules specified with violation counts; no code written.
