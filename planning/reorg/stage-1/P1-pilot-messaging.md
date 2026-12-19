# P1: pilot group `@eristack/messaging` (execution, Step 5 pilot)

**Why a pilot:** one small group (2 packages: `comms`, `email-template`) discovers every wrinkle (tests, skills, ticket.yaml, checks, codemod) before the 9 other groups. Your most important deliverable besides the working group is **`planning/reorg/stage-1/group-recipe.md`**: the exact, numbered, mechanical recipe a cheaper worker can follow for the next group with NO judgement. Write it as you discover things.

**Read first:** `../README.md`, `../../../CONTRIBUTING.md`, `../../../AGENTS.md`, `../directive.md` §4.1, §4.2a, §12 (D1 to D18), `../mapping.yaml` (rows whose `new` starts `@eristack/messaging`), `../migration-plan.md` Step 5, and the current `packages/service/comms` and `packages/service/email-template` (all files). Run the Intent `load` commands AGENTS.md lists for comms (`pnpm exec intent load` if network is refused).

**Hard rules:** you MAY create/edit: `packages/groups/messaging/**` (new), `packages/service/comms/**` and `packages/service/email-template/**` (only `git mv`/delete), `tooling/reorg/**` (new codemod), `tooling/checks/mapping.mjs` (add `--group <name>`), `tooling/checks/peers-baseline.json` (only via `--write-baseline`), root `package.json` (`intent.skills` entries for these two packages only), files elsewhere ONLY when the codemod rewrites an old specifier (list them), `.changeset/**` per repo policy, the two planning outputs. **Never:** `git commit/push/merge/reset/rebase`, `npm publish`, touch `../tiga-sekawan-erp`, touch other groups' source. `pnpm install` is ALLOWED once at the end for this task only (request full permissions; it is needed to link the new workspace package); say so in the output. Anything surprising or ambiguous: write it under `## Decisions needed` in `out-P1.md` and take the most conservative choice that keeps `pnpm check` green.

## Target layout
```
packages/groups/messaging/
  package.json            name @eristack/messaging, version 0.1.0, union of both packages' deps/peers (optional flags preserved), exports for every mapping row, files, publishConfig, repository.directory
  tsup.config.ts          one entry per exports subpath, same externals as before (merged)
  tsconfig.json, tsconfig.build.json, vitest.config.ts  (merged from comms, same options)
  src/comms/**            git mv from packages/service/comms/src/** (keep structure)
  src/email-template/**   git mv from packages/service/email-template/src/**
  tests/comms/**, tests/email-template/**   git mv of old tests (fix relative imports)
  docs/comms/**, docs/email-template/**     git mv of old docs; plus new docs/index.md (<=40 lines: what the group is, table of subpaths with one-line purpose, link to each member's docs)
  skills/<skill>/SKILL.md git mv of every skill dir unchanged in name
  ticket.yaml             merged
  README.md, LICENSE, CHANGELOG.md (fresh, one line)
```
Export mapping: new specifier `@eristack/messaging/<member>[/sub]` -> `./<member>[/sub]` entry, built from `src/<member>/[sub/]index.ts` (root `.` of the old package becomes `src/<member>/index.ts`). There is NO root `.` export and no root barrel. `main/module/types` top-level fields: omit.

## Steps
1. **Codemod** `tooling/reorg/codemod.mjs` (plain Node ESM, no deps): `node tooling/reorg/codemod.mjs --mapping planning/reorg/mapping.yaml --group messaging [--write] <paths...>`. Rewrites, in `.ts .tsx .mts .json .md .mdx .yaml` text, every old specifier of the group (quoted or in backticks, longest match first: `@eristack/comms/drizzle` before `@eristack/comms`) to its `new` value; never rewrites `CHANGELOG.md`, `node_modules`, `dist`, `archive`, `planning`. Default is dry run printing `file:line old -> new`. Skips rows with status `dropped`. Add a small vitest-free self test script `tooling/reorg/codemod.selftest.mjs` run with `node` that asserts longest-match and no-op on unrelated names (`@eristack/comms-foo`).
2. **Move** sources with `git mv` per the layout. Old package dirs end up with nothing but node_modules/dist leftovers: delete the dirs (`git rm -r` the tracked remainder, e.g. README, CHANGELOG, LICENSE, package.json, tsconfigs, ticket.yaml, vitest config).
3. **Fix intra-package imports**: inside `src/<member>/**` relative imports stay valid. Imports of the other messaging member by bare old specifier become a relative path inside the same package (e.g. `../email-template/index.js`) — run the codemod, then replace any resulting `@eristack/messaging/...` self-reference inside `packages/groups/messaging/src` by relative paths (self-references are not allowed in source).
4. **package.json**: merge. Rules: dependencies = union; peerDependencies = union, an `@eristack/*` peer on a sibling member is dropped (now internal); `peerDependenciesMeta.optional` is true for any peer not needed by EVERY subpath (use `node tooling/checks/peers.mjs` to confirm); devDependencies = union; scripts as in the old packages; `keywords` merged; `description`: "Outbound messaging: email/SMS/WhatsApp hub with vendor drivers, and logic-free email templates".
5. **Repo-wide rewrite**: run the codemod with `--write` over `packages apps README.md AGENTS.md examples tooling` (not `planning`). List the changed files in `out-P1.md`. Then `pnpm sync` and root `package.json` `intent.skills` entries: skill ids become `@eristack/messaging#<skill-dir-name>`. Look at how `tooling/sync.mjs` and `tooling/checks/skills.mjs` derive ids; adapt only data, not logic; if logic must change, record under Decisions needed.
6. **Checks**: update `tooling/checks/mapping.mjs` so `--new --group messaging` verifies each non-dropped messaging `new` resolves to an `exports` entry of `@eristack/messaging` whose dist files exist. Regenerate `peers-baseline.json` ONLY if keys for comms/email-template disappeared (stale) and nothing new appeared; show the diff in `out-P1.md`.
7. **Changeset policy**: follow `tooling/checks/changesets.mjs`; if it demands a changeset for a brand new package, add `.changeset/messaging-initial.md` (`"@eristack/messaging": patch`).
8. `pnpm install` (full permissions), then `pnpm sync`, then `pnpm check`. Iterate until green. Do not weaken or skip any check or add waivers; if a check blocks you, stop and record it.
9. Write `group-recipe.md`: numbered steps, exact commands, file-level rules, the list of tooling files you touched, gotchas, and a checklist "done means". Include timings and approximate size of the diff.

## Output `planning/reorg/stage-1/out-P1.md`
Per step: done/blocked, evidence (command + tail of output), files changed counts (`git status --short | wc -l`), `## Decisions needed`, `## Blockers`, final `pnpm check` tail, and `git status --short | head -40`.

## Acceptance
`pnpm check` exit 0; `node tooling/checks/mapping.mjs --new --group messaging` passes; no file under `packages/service/comms` or `packages/service/email-template` remains; `rg "@eristack/(comms|email-template)\b" --glob '!planning' --glob '!CHANGELOG.md' --glob '!archive' --glob '!node_modules' --glob '!dist' --glob '!pnpm-lock.yaml'` returns nothing except intentional prose you list; the new package `dist/` contains every exports target. `group-recipe.md` exists and is complete enough for another worker to repeat on `payments`.
