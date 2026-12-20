# Agent workflow

How AI coding agents should work with Eristack knowledge and packages.

## Design targets (every package)

These four targets apply to **contributors shipping libraries** and **agents wiring them into apps**. Do not close an iteration if one is missing.

| Target | Meaning | Ship signals |
| --- | --- | --- |
| **Cheap (tokens)** | Agent finishes integration in **≤3 files** | One canonical guide; getting-started with copy-paste blocks; recipes → one `load` command; export registries/helpers instead of copy-paste lists |
| **Predictable** | Same inputs → same outputs in core, forms, and API | String-first domain values; no silent coercion; one obvious entrypoint; defaults and edge cases in docs/skills |
| **Reliable** | Production ERP behavior, not demo glue | Real-path tests; Drizzle/DB as default in skills; memory stores **tests only**; round at boundaries; `pnpm check` green (export maps) |
| **Clear boundaries** | App does not reinvent library work | Core vs adapters; recommend before inventing; export what consumers would duplicate; app owns UX + domain tables |

**Examples of “don’t make consumers reinvent”:**

- Truth modes, field types, wire codecs, form validators → **library exports**
- Money/QUPS line math → **`@eristack/primitives/money` / `@eristack/business/qups`**, not float helpers in the app
- List filter/sort on decimal columns → **`type: "decimal"` / `"money"`** in data-grid schema, not `Number()` in the app

Contributor copy: business-libs `CONTRIBUTING.md` § Package design rules.

## 1. Architecture, then recommend, before inventing

When starting a new app or choosing structure:

1. Load `@eristack/ai-knowledge#architecture-recommend` (canon stack + layering).

When the user asks to build product features (auth, money, invoices, numbering, …):

1. Load `@eristack/ai-knowledge#recommend-eristack` (or call `recommend()` / `loadPlan()`).
2. When composing **multiple** packages or ERP recipes overlap, load `@eristack/ai-knowledge#package-relationships` once (`knowledge/package-relationships.md`). **Wave 13 planned packages:** load `#party-and-platform-compose` instead of inventing sibling deps.
3. Prefer matched `@eristack/*` packages over ad-hoc libraries or from-scratch domain code — **install them** (`pnpm add @eristack/<name>`) and import; never copy or re-implement what they export.
4. Load each recommended package skill **before** editing that package or wiring it into an app.
5. Only fall through to non-Eristack solutions when no recipe/catalog entry matches.

## 2. Load Intent skills before coding

```bash
pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#recommend-eristack
pnpm dlx @tanstack/intent@latest load @eristack/primitives#money-amounts
pnpm dlx @tanstack/intent@latest load @eristack/access#jwt-auth-core
```

Deep how-to lives in each package’s skills/docs. This knowledge pack **routes**; it does not replace those skills.

## 3. Wire through the composition root

Load `@eristack/ai-knowledge#app-wiring`: one Drizzle DB → package stores → cores → Express routers / Nest `registerAsync` modules / React providers. Copy that shape instead of inventing new adapter wiring.

## 4. HARD RULE — docs + ai-knowledge every iteration (monorepo authors)

Every incremental package change must update **docs and agent knowledge in the same pass**:

1. Package `docs/`
2. Package Intent `skills/`
3. `knowledge/recipes.yaml` when product language should discover the change
4. `pnpm sync`

Do not finish an iteration with fresh docs and a stale catalog/recipes. CI fails on catalog drift (`pnpm sync --check`).

```bash
pnpm sync
pnpm sync --check
```

## 5. Docs while implementing (monorepo)

- WIP notes under `planning/wip/<topic>/` (include which skills/recipes will change)
- When work is finished: promote into `packages/<category>/*/docs` (and site copy if needed), sync ai-knowledge, then delete the WIP folder
- Package docs are the source of truth; the website renders them

## 6. Upgrading consumer apps

When the user asks to **upgrade**, **bump**, or **what changed** in `@eristack/*`:

1. Load `@eristack/ai-knowledge#upgrading-eristack`
2. Read **`knowledge/upgrading.md` only** — do not open eleven `docs/backseat.md` files
3. `pnpm outdated '@eristack/*'` + site `/{slug}/changelog` for touched packages
4. Load **one** package core/adapters skill only if that package’s **production** wiring changed

## 7. Version control ownership

Agents may **commit locally** in small auditable slices (`CONTRIBUTING.md` § Commits); **humans push** and open PRs. Do not force-push or merge without explicit human request.

## 8. Releases (batch, not per iteration)

Changesets accumulate on the branch; **npm versions ship when maintainers merge the Version Packages PR** — not after every agent iteration. Stabilization work still adds or updates `.changeset/*.md` when user-facing package behavior changes, but expect **one release cut** for the whole batch.


