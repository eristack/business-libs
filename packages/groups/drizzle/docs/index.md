---
title: "@eristack/drizzle"
description: openDrizzle app boot, schema helpers, and drizzle-kit config fragments.
---

# @eristack/drizzle

One npm package; runtime boot and kit helpers ship as separate subpaths.

| Subpath | Purpose |
| --- | --- |
| `@eristack/drizzle` | `openDrizzle`, dialect resolution, redacted health location |
| `@eristack/drizzle/schema` | Spine table composer and dialect column helpers |
| `@eristack/drizzle/kit-helpers` | `defineEristackDrizzleConfig`, pg/sqlite drizzle-kit templates |
| `@eristack/drizzle/child-delta` | Diff child rows by id / parent+key / singleton and write only the delta |

## Docs

- [Getting started (openDrizzle)](./getting-started.md)
- [Schema helpers](./schema.md)
- [Kit helpers](./kit-helpers/index.md)

## Skills

```bash
pnpm dlx @tanstack/intent@latest load @eristack/drizzle#drizzle-core
pnpm dlx @tanstack/intent@latest load @eristack/drizzle#drizzle-kit-helpers-core
```