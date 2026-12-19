# W3 — Backseat cycle, exact

**Read first:** [`../README.md`](../README.md) rules. **Output:** `planning/reorg/stage-0/out-W3-backseat-cycle.md`.

## Goal

Describe precisely how `@eristack/backseat` and the spine packages depend on each other, so the planner can choose between the three options in `directive.md` §4.4.

## Context (verify, do not trust)

`packages/infrastructure/backseat/src/seeds/horizon-document-spine.ts` dynamically imports `@eristack/pbac/backseat`, `@eristack/epoch/backseat`, `@eristack/qups/backseat`, `@eristack/jwt-auth/backseat`. Those packages in turn have `@eristack/backseat` as a peer.

## Steps

1. Read `packages/infrastructure/backseat/package.json` and list every `@eristack/*` peer and the subpath that uses it (find by `rg` in `packages/infrastructure/backseat/src`).
2. For each of those peers, list what the peer imports **from** `@eristack/backseat` (find by `rg "@eristack/backseat" packages/*/*/src` in that package). Separate **type-only** imports (`import type`) from **value** imports.
3. For every edge in step 1 and 2 answer: *is it needed at runtime, at type level only, or only in seeds/tests?*
4. Read `packages/infrastructure/backseat/tsconfig.json` and `peer-stubs/` and explain in 5 lines what the current workaround does and what it cannot catch.
5. List the files in `backseat/src` that would have to move or change if backseat stopped importing any spine package (candidate option 1: invert), as a plain list. Do not edit them.
6. Count how many spine packages have a `/backseat` subpath and a `/backseat/store` subpath.

## Output format

```
# W3 backseat cycle
## 1. Backseat -> spine edges (file:line, runtime|type|seed|test)
## 2. Spine -> backseat edges (file:line, value|type)
## 3. Verdict per edge
## 4. What the current stub workaround covers and misses
## 5. Files that would change under "invert"
## 6. Counts
## Blockers
```

## Acceptance

Every edge has a file path and line number. Every verdict is one of `runtime`, `type-only`, `seed-only`, `test-only`. No recommendations. Paste `git status --short` showing only the output file.
