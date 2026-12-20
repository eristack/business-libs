# P1 output — `@eristack/messaging` pilot

## Step status

| Step | Status | Evidence |
| --- | --- | --- |
| 1 Codemod | done | `node tooling/reorg/codemod.selftest.mjs` → `codemod.selftest: OK`; dry-run sample longest-match verified |
| 2 Move (`git mv`) | done | `git ls-files packages/service/comms packages/service/email-template` → `0`; `rm -rf` removed untracked `node_modules` leftovers |
| 3 Intra-package imports | done | No `from "@eristack/messaging` in `packages/groups/messaging/src`; tests fixed to `../../src/comms/` and `../../src/email-template/` |
| 4 `package.json` merge | done | `packages/groups/messaging/package.json` — 15 export subpaths, merged peers/deps, `@eristack/entity-id` optional in `peerDependenciesMeta` |
| 5 Repo-wide rewrite | done | `node tooling/reorg/codemod.mjs … --write packages apps README.md AGENTS.md tooling` → **102 replacements, 38 files** (second pass + manual recipe/site fixes; `examples/` missing — see Decisions) |
| 6 Checks | done | `tooling/checks/mapping.mjs` `--group messaging`; `peers-baseline.json` removed stale `b\|@eristack/comms\|@eristack/entity-id` |
| 7 Changeset | done | `.changeset/messaging-initial.md` (`patch` on `@eristack/messaging`) |
| 8 Install + sync + check | done | `pnpm install` (full permissions); `pnpm sync`; `pnpm check` → exit **0** (tail below) |
| 9 `group-recipe.md` | done | `planning/reorg/stage-1/group-recipe.md` |

### Codemod `--write` files (38, FACT from command stderr)

First successful run (`packages apps README.md AGENTS.md tooling`): hub.test, drizzle.integration, express.e2e, idempotency-race, resend/sendgrid tests, comms + email-template docs/skills (partial), driver-catalog, party-and-platform-compose + package-relationships knowledge, listing.yaml, oauth/jwt-auth/outbox/phone/email-address docs+skills, pdf-render/spreadsheet-render docs, README paths, generated catalog/recipes (later superseded by `pnpm sync`).

### `pnpm sync` + root wiring

- `package.json`: `devDependencies` + `intent.skills` — `workspace:@eristack/messaging` replaces `comms` + `email-template`.
- `recipes.yaml`: package refs `@eristack/messaging` with skills `comms-core` / `email-template-core`; rationale uses `@eristack/messaging#…` load ids.

### Peers baseline diff (FACT)

Removed one stale key:

```diff
-  "b|@eristack/comms|@eristack/entity-id",
```

No new baseline keys after marking `@eristack/entity-id` optional on `@eristack/messaging`.

### Final `pnpm check` tail (FACT)

```
  ✓ turbo build typecheck test (affected) (46.0s)
  ✓ export maps resolve to dist (0.2s)
  ✓ peer lint (0.1s)
  ✓ mapping table (0.0s)

✓ check passed
```

### Mapping acceptance (FACT)

```
node tooling/checks/mapping.mjs --new --group messaging
mapping: OK — 266 rows, 266 current exports across 69 packages
```

### Changed files count (FACT)

`git status --short | wc -l` → **119**

### `git status --short | head -40` (FACT)

```
 M AGENTS.md
 M README.md
 M apps/web/src/lib/ecosystem-content.ts
 M apps/web/src/lib/get-started-content.ts
 M apps/web/src/lib/site.ts
 M package.json
 M packages/ai/ai-knowledge/...
R  packages/service/comms/... -> packages/groups/messaging/...
D  packages/service/comms/package.json
… (see full `git status` locally)
```

### Intentional remaining `@eristack/comms` / `@eristack/email-template` prose (FACT: `rg`)

| Location | Why kept |
| --- | --- |
| `packages/groups/messaging/CHANGELOG.md` | Names the superseded npm packages |
| `.changeset/messaging-initial.md` | Release note context |
| `tooling/reorg/codemod.selftest.mjs` | Fixture for old specifiers |
| `archive/**` | Read-only history (excluded from codemod) |

## Decisions needed

1. **Structural `mapping.mjs` (INFERENCE):** After removing old packages, check (1) failed until ported rows treat `new` as satisfied when `current.has(r.new)`. Implemented in `tooling/checks/mapping.mjs` (not only `--group` dist verify). Confirm this is acceptable for all future group ports.
2. **`apps/web/src/lib/site.ts` (INFERENCE):** Replaced separate `comms` + `email-template` slugs with one `messaging` entry — required by `tooling/lib/web-site.mjs` (one slug per publishable package). Doc links now `/docs/messaging` and `/docs/messaging/comms/vendors`.
3. **`examples/` path (FACT):** P1 step 5 lists `examples` but repo has no `examples/` directory; codemod aborted when it was included first run.
4. **Recipe / catalog skill ids (FACT):** `sync-catalog.mjs` expects `name: "@eristack/messaging"` + `#comms-core`, not `@eristack/messaging/comms#comms-core`. Subpath remains in import examples only.
5. **`driver-catalog.ts` `exportPath` strings (INFERENCE):** Left as consumer-facing `@eristack/messaging/comms/*` literals (not TS self-imports).

## Blockers

(None.)