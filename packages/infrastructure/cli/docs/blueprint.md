---
title: Blueprint
description: eristack.json fields, composer layer order, and ownership hashes on generated files.
---

# Blueprint

`eristack.json` is committed at the generated app root. It is the single record of answers. Keys are sorted. The composer writes it on every successful `plan` / `init`. `eristack add` updates `answers` and `installed` after overlaying new layers.

## Fields

Example from `--preset minimal-api-express-drizzle`:

```json
{
  "answers": {
    "archetype": "custom",
    "authorization": "rbac",
    "buildOrder": "backend-first",
    "deploy": "node",
    "frontend": "api-only",
    "http": "express",
    "modules": ["documents"],
    "orm": { "primary": "drizzle", "sibling": null },
    "project": {
      "extraLocales": [],
      "gitInit": true,
      "install": true,
      "name": "minimal-api",
      "scope": null
    },
    "signIn": [],
    "tenancy": { "gateway": "none", "mode": "single" }
  },
  "blueprint": "1",
  "installed": [
    "base",
    "deploy-node",
    "http-express",
    "module-documents",
    "orm-drizzle"
  ],
  "kind": "erp",
  "standards": "2026.12"
}
```

| Field | Meaning |
| --- | --- |
| `kind` | Always `erp` in this version |
| `blueprint` | Template generation, currently `"1"` |
| `standards` | `erp-standards.yaml` version the app was created against (`2026.12`) |
| `answers` | Normalized answers. `orm.sibling` is `null` when the answers file said `none`. `tenancy.mode` is the `tenancy` answer; `tenancy.gateway` is the `gateway` answer |
| `answers.modules`, `signIn`, `project.extraLocales` | Sorted arrays |
| `answers.project` | `name`, `scope`, `extraLocales`, `gitInit`, `install` |
| `installed` | Layer ids applied, sorted |

`costing`, `oauthProviders`, and `qa` appear on `answers` only when those follow-ups are present. Costing is asked only with `modules` including `inventory`. `oauthProviders=google` is offered with `signIn` `oauth-client`. `qa=playwright` is offered only with `frontend=react`; the default is `none`.

## Layer order

The composer copies files in this fixed order, then applies marker patches (`// @eristack:middleware` and similar), then merges `deps`, `scripts`, and `.env.example` keys:

1. `base`
2. `http-express`
3. `http-nest`
4. `orm-drizzle`
5. `orm-prisma`
6. `orm-drizzle-sibling`
7. `orm-prisma-sibling`
8. `tenancy`
9. `gateway-vercel`
10. `frontend-react`
11. `qa`
12. `buildorder-backseat-first`
13. `module-documents`
14. `module-accounting`
15. `module-inventory`
16. `module-payments`
17. `module-messaging`
18. `module-files`
19. `oauth-client`
20. `oauth-provider`
21. `magic-link`
22. `api-keys`
23. `abac`
24. `deploy-vercel`
25. `deploy-node`

Only the layers your answers need are applied. `plan --json` lists the others under `omitted`, including `apps/web`. When two layers ship the same patch (magic link and messaging both need the comms tables), it is applied once.

`base` always brings the mandatory standards packages that do not depend on HTTP or ORM adapters. `http-express` wires Express. `http-nest` wires Nest `registerAsync` modules with explicit `@Inject(...)` on every constructor param. `orm-drizzle` wires `openDrizzle` (`@eristack/drizzle`), dialect `pgsql` in production and `sqlite` in tests. `module-documents` adds header + QUPS lines, `version` / `expectedVersion`, doc-number `next` inside the insert transaction, and pbac transitions. `module-accounting` adds a text-id chart of accounts, the hash-chained financial ledger Drizzle store, fiscal-period checks, `POST /documents/:id/post`, and ledger snapshot/verify routes. `module-inventory` adds text-id items and locations, goods receipt and goods issue documents, stock-movement qty chains, valuations for the chosen costing method, and on-hand / valuation / verify routes. `module-messaging` adds the comms hub with the memory vendor driver, email-template escaping, and outbox delivery of published-document email. `module-files` adds file-manager with the memory storage driver, FileRef JSON on the document, stub PDF render, and CSV export.

Templates import existing `@eristack/*` exports. `@eristack/*` versions in a default `init` come from `catalog.json` in this package. `--link-workspace` rewrites those deps to local `link:` paths.

Generated layout:

```text
apps/api            Express or Nest; thin; calls business
packages/contracts  shared request/response types
packages/domain     business layer: use-cases + @eristack cores
packages/db         persistence: schema/*.schema.ts, stores, migrations
eristack.json  AGENTS.md  .github/workflows/ci.yml  turbo.json  pnpm-workspace.yaml
```

`apps/web` is omitted for `frontend=api-only`. `AGENTS.md` lists the `pnpm exec intent load` commands for installed skills. Locales `en` and `id` ship with matching keys.

## Ownership hashes

After compose, most generated files start with a header that names the owning layer and a SHA-256 of the body (trailing newline, `\n` newlines):

```text
// @eristack layer=http-express hash=sha256:<64 hex chars>
```

Markdown and HTML use `<!-- @eristack layer=… hash=sha256:… -->`. YAML uses `# @eristack layer=…`. JSON files are canonical (sorted keys, 2-space indent, trailing newline) and carry no hash header. Schema codegen (`*.generated.ts`), files under `/drizzle/`, and `.sql` stay byte-identical to their tools and skip the header.

The hash covers the body after the header line. Same answers produce the same bytes.

## Compose in code

The root export has no Node imports, so the same planner runs in a browser. `@eristack/cli/node` reads the files.

```ts
import { buildLayer, composeWithOrigins, normalizeAnswers, resolveOrThrow } from "@eristack/cli";
import { loadCatalog, loadStandards, readLayerSource } from "@eristack/cli/node";

const { decisions, standards } = loadStandards();
const answers = normalizeAnswers(
  { archetype: "custom", project: { name: "acme-erp" } },
  decisions,
  { useDefaults: true },
);
const resolved = resolveOrThrow(answers, decisions, standards);
const catalog = loadCatalog();
const { files, origins } = composeWithOrigins({
  blueprint: resolved.blueprint,
  layers: resolved.layers.map((id) => buildLayer(readLayerSource(id), answers, catalog)),
});
```

`files` maps each path to its content, the same bytes `init` writes. `origins[path]` says where a file came from:

| Field | Meaning |
| --- | --- |
| `layer` | The layer that ships the file |
| `changedBy` | Other layers that changed it, in the order they were applied |
| `inserted` | The lines those layers put in: `{ layer, from, to }`, 1-based and inclusive. Empty for JSON, which is merged and sorted |

For a page that runs without a server, serve the `readLayerSource` results and `catalog.json` as one JSON file and call `buildLayer` in the browser. [eristack.dev/en/cli](https://eristack.dev/en/cli) works this way.
