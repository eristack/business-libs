# Group package mechanical recipe (from P1 `@eristack/messaging`)

Approximate diff size: **~120 files**, **~45 min** agent time including one `pnpm check` iteration (test import paths).

## Prerequisites

- Read `planning/reorg/mapping.yaml` rows for the group (`new` prefix `@eristack/<group>/…`).
- Branch has `tooling/reorg/codemod.mjs` (copy from P1 or reuse).

## 1. Codemod (verify before moving)

```bash
node tooling/reorg/codemod.selftest.mjs
node tooling/reorg/codemod.mjs --mapping planning/reorg/mapping.yaml --group <group> <sample-file>
```

## 2. Create target tree + `git mv`

```bash
mkdir -p packages/groups/<group>/{src,tests,docs,skills}
# For each member <m>:
git mv packages/<layer>/<m>/src packages/groups/<group>/src/<m>
git mv packages/<layer>/<m>/tests packages/groups/<group>/tests/<m>
git mv packages/<layer>/<m>/docs packages/groups/<group>/docs/<m>
# Skills: mv each skills/<skill>/ dir to packages/groups/<group>/skills/<skill>/
git rm packages/<layer>/<m>/{package.json,tsconfig*.json,tsup.config.ts,vitest.config.ts,ticket.yaml,README.md,CHANGELOG.md,LICENSE}
```

**Rule:** No root barrel in the group package. Old root `src/index.ts` → `src/<member>/index.ts`.

## 3. Fix tests

Replace `../src/` in `tests/<member>/` with `../../src/<member>/`.

## 4. `packages/groups/<group>/package.json`

- `name`: `@eristack/<group>`, `version`: `0.1.0`, `repository.directory`: `packages/groups/<group>`.
- **No** `main` / `module` / `types` / root `.` export.
- `exports`: one entry per mapping row; keys `./<member>` or `./<member>/<sub>`; dist paths `./dist/<member>/…/index.js`.
- Merge `dependencies` / `devDependencies` / `keywords` / `scripts`.
- `peerDependencies`: union; drop `@eristack/*` peers that are now internal members.
- `peerDependenciesMeta.optional`: true for any peer not required by **every** subpath (`node tooling/checks/peers.mjs`).

## 5. Build config

- `tsup.config.ts`: one entry per export, paths `src/<member>/….ts`; merge `external` from members.
- `tsconfig.json`: `rootDir: "src"`, `include: ["src"]`.
- `vitest.config.ts`: `include: ["tests/**/*.test.ts"]`.
- `ticket.yaml`: merged scope + all skill dir names.
- `docs/index.md` (≤40 lines): group purpose + subpath table + links to `docs/<member>/`.
- Fresh `README.md`, `CHANGELOG.md` (one line), copy `LICENSE`.

## 6. Repo-wide specifier rewrite

```bash
node tooling/reorg/codemod.mjs --mapping planning/reorg/mapping.yaml --group <group> --write \
  packages apps README.md AGENTS.md tooling
```

(Omit missing paths like `examples/`.)

**Manual follow-ups (P1 learnings):**

- `packages/ai/ai-knowledge/knowledge/recipes.yaml`: `packages[].name` = `@eristack/<group>`; rationale `Load @eristack/<group>#<skill>`.
- Prose in markdown without quoted specifiers: `perl -pi` or edit skills/docs.
- `apps/web/src/lib/site.ts`: **one** slug matching package folder name (`messaging`); `directory: packages/groups/<group>`.

## 7. Root `package.json`

- Replace each old member in `devDependencies` + `intent.skills` with single `workspace:@eristack/<group>`.

## 8. Tooling touched (P1)

| File | Change |
| --- | --- |
| `tooling/reorg/codemod.mjs` | New |
| `tooling/reorg/codemod.selftest.mjs` | New |
| `tooling/checks/mapping.mjs` | `--group`; port-row structural tolerance; dist exists when `--new --group` |
| `tooling/checks/peers-baseline.json` | Remove stale keys for deleted package names |

## 9. Changeset

If new group package name:

```markdown
---
"@eristack/<group>": patch
---
Initial group package …
```

## 10. Install, sync, check

```bash
pnpm install   # full permissions once
pnpm sync
pnpm check
node tooling/checks/mapping.mjs --new --group <group>
```

Iterate until green. Do not waive checks.

Remove leftover `packages/<layer>/<member>/` dirs (`rm -rf` if only `node_modules`).

## Gotchas

- Codemod only rewrites **quoted** `@eristack/…` specifiers; YAML/markdown prose needs a second pass.
- `pnpm sync` fails if recipes reference `@eristack/<group>/<member>` as package **name**.
- Web site enforces slug set = publishable package slugs under `packages/*/*`.
- Peer rule **b**: subpath-only peers must be `peerDependenciesMeta.optional`.
- First codemod run fails fast if any path argument is missing.
- **2026-12-19 (`payments`):** tsup array entries under `src/<member>/…` may emit JS at `dist/<sub>/` instead of `dist/<member>/<sub>/` (e.g. `payment-manager`). Use an **object** `entry` map (`"payment-manager/index": "src/payment-manager/index.ts"`, …) so `exports` dist paths match `tsc` declarations.
- **2026-12-19 (`payments`):** after deleting a `dropped` subpath, `mapping.mjs` must treat `status: dropped` as satisfied when `old` is no longer a current export (same spirit as port-row `new` tolerance).
- **2026-12-19 (`files`):** `backseat-adapter` mapping rows target `@eristack/backseat/modules/…`, not the group prefix — extend `codemod.mjs` `replacementsForGroup` to rewrite `old` → `@eristack/<group>/<member>/backseat[…]` for members in the group; export temporarily at `./<member>/backseat` (+ `/store`).
- **2026-12-19 (`drizzle`):** When mapping `status: unchanged` keeps the npm name (`@eristack/drizzle`), retain root `.` / `./schema` exports and top-level `src/` layout; only ported members (e.g. `kit-helpers`) use `src/<member>/`. Codemod rewrites only `port` rows (`drizzle-kit-helpers` → `./kit-helpers`). Adding a peer-less subpath may require `peerDependenciesMeta.optional` for runtime-only peers (e.g. `drizzle-orm`).
- **2026-12-19 (`access`):** Merged group `tsconfig.json` needs `experimentalDecorators` + `emitDecoratorMetadata` (Nest adapters in rbac/abac/pbac/jwt-auth/oauth). Consumers cannot `workspace:*` peer **subpaths** (`@eristack/access/pbac`) — peer and `pnpm.overrides` use `@eristack/access` only; import subpaths in source. `data-grid` ↔ `access` cycle: keep cross-package tests on relative `../../../groups/access/src/…` imports, not workspace devDeps.
- **2026-12-19 (`ui`):** Merged `tsconfig.json` needs `"jsx": "react-jsx"` and `"lib": ["ES2022", "DOM"]` (all members are React). `design-system/tokens.css` stays at export `./design-system/tokens.css` pointing at `src/design-system/tokens.css`; add `sideEffects: ["**/*.css"]` and include the css file in `files`. No cross-member `@eristack/*` imports existed in source — only external peers remain. `@tanstack/react-router` devDep is a pinned semver (not `catalog:`). Collapse `apps/web` site to one `ui` slug. `recipes.yaml` `packages[].name` must be `@eristack/ui` (not `@eristack/ui/<member>`); agensi-pack fails on bare old npm names in `knowledge/*.md`.

## Done means

- [ ] `pnpm check` exit 0
- [ ] `node tooling/checks/mapping.mjs --new --group <group>` exit 0
- [ ] No tracked files under old member package dirs; no stray tracked metadata
- [ ] `rg '@eristack/(old-member)\b'` clean outside `planning/`, `archive/`, `CHANGELOG.md`, codemod tests, intentional prose listed in `out-P*.md`
- [ ] `packages/groups/<group>/dist/` satisfies all `exports`
- [ ] `group-recipe.md` updated if new gotcha found
- (planner, access) Run `pnpm install` as the LAST step after every `package.json` edit, then confirm `pnpm install --frozen-lockfile` prints no "doesn't match" line. CI fails on a stale lockfile even when `pnpm check` passes locally.
- **2026-12-19 (`runtime`):** `codemod.mjs --group` must only rewrite mapping rows with `status: port` or `backseat-adapter` — not `planner-assigned-*` rows whose `new` starts with `@eristack/<group>/` (e.g. `runtime/store/*` before Stage 3). Until store source moves, add temporary `src/store/*` re-export barrels from `@eristack/backseat/*` on `@eristack/runtime`.
- **2026-12-19 (`primitives`):** When generating `exports` from `mapping.yaml`, keys must be `./<member>` (leading `./`), not `/<member>` — Node export maps reject the latter. After `pnpm install`, collapse `@eristack/primitives/<member>` **workspace:** devDeps and semver `peerDependencies` on other groups to a single `@eristack/primitives` peer + `workspace:*` devDep (subpaths are imports only, not installable package names). Intra-group `src` imports: `currency-pair` → `../../money/index.js`; `fiscal-calendar` → `../../timestamp/index.js`.
