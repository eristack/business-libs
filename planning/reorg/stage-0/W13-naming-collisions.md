# W13: naming collisions and the backseat root split
**Read first:** [`../README.md`](../README.md) and [`../directive.md`](../directive.md). Read-only on everything except your one output file. No installs, builds that write outside `dist/`, commits, or pushes. Label claims FACT or INFERENCE. Problems go under `## Blockers`. Do not read `archive/` or `packages/ai/ai-knowledge/src/generated/*`.
**Inputs:** `out-W6a-exports.md`, `out-W6b-exports.md`, `out-W7-mapping.yaml`.
**Output:** `stage-0/out-W13-naming.md`

## Task
1. For each group, list new subpath names (second segment of the new specifier). Flag any that are awkward or ambiguous (e.g. `runtime/store` vs `runtime/rest`), any subpath that is both a package name and an adapter name, and lengths over 3 segments. FACT list, INFERENCE for the flags.
2. Exported-name duplicates ACROSS different packages inside the same group (not just within a package). Table: name, packages. This matters for any future group-level barrel.
3. Split the 56 exported names of backseat root `.` (source `packages/infrastructure/backseat/src/index.ts`) into A (errors, conflict contract, store/port types) and B (engine, routing, route registration). Read the source files; one table row per name with the definition's file path. If a name is ambiguous, mark UNSURE with a reason.
4. For group `ui`: any CSS side-effect files (`tokens.css`, `erista-*` styles) and how they are shipped (`exports`, `sideEffects`). One row per package.

## Acceptance
All 56 backseat names classified; counts for A, B, UNSURE.
