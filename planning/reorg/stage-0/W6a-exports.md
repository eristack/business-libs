# W6a — Public exports per subpath (packages in layers: primitive, registries, capability, ai, infrastructure)

**Read first:** [`../README.md`](../README.md) rules. **Output:** `planning/reorg/stage-0/out-W6a-exports.md`.

## Goal

Raw material for the old-name -> new-name mapping table: for every package and every subpath, list what it exports, so the mapping can be built without opening 70 packages again.

## Scope

Every `packages/primitive/*`, `packages/registries/*`, `packages/capability/*`, `packages/ai/*`, `packages/infrastructure/*` package. Do NOT cover `service` or `ui` (another worker does).

## Steps

For each package:
1. Read `package.json` `exports`. For each entry (including `"."`), record the subpath key and the **source file** it builds from (find it through `tsup.config.ts` `entry`, or by matching the path under `src/`). If you cannot determine the source file, write `unknown` and add it to `## Blockers`.
2. Read that source file. List exported **names** (functions, classes, types, constants). If the file uses `export * from "./x"`, follow it **one level** and list names from `./x`; if that file also re-exports with `*`, write `(re-exports ./y)` and stop. Do not guess names.
3. Record the count of exported names per subpath.
4. List any other `@eristack/*` package this subpath imports (value or type) and any non-`@eristack` runtime package it imports (e.g. `decimal.js`, `zod`, `drizzle-orm`, `react`, vendor SDKs). Use `rg` on that file and the files it re-exports from.

## Output format (one block per package)

```
### @eristack/<name>  (layer, version)
| subpath | source file | exported names (count) | names | imports @eristack/* | imports external |
```
After all packages: a totals table `packages / subpaths / names`.

## Acceptance

- Every package in scope appears (state the count and list any skipped, with reason).
- Counts equal the number of names listed.
- Nothing was built, installed, or edited. Paste `git status --short`; only the output file may be new.

## Do not

No grouping, no renaming proposals, no recommendations.
