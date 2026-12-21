# Drizzle DDL golden baselines (pre-`@eristack/schema` migration)

These SQL fixtures are **oracles** for the upcoming generator migration: regenerated Drizzle table code must produce byte-identical DDL (per dialect) compared to the hand-written factories captured here.

## Regenerate

From the **repository root** (ensure built `dist` for migration-scope packages is current):

```bash
pnpm turbo run build --filter=@eristack/runtime --filter=@eristack/messaging --filter=@eristack/payments --filter=@eristack/files --filter=@eristack/access --filter=@eristack/business --filter=@eristack/primitives
node packages/groups/schema/scripts/capture-baseline.mjs --write
```

## Verify

```bash
node packages/groups/schema/scripts/capture-baseline.mjs --check
```

`manifest.json` lists each package area, factory import path, exported factory names, and physical table names. Default and `.prefix-demo` variants prove prefix / custom table-name handling. Backseat `store` fixtures cover **pgsql** and **sqlite** only (no MySQL factory).