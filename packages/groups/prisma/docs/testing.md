---
title: Testing
description: Repo test harness for Prisma integration tests without app-generated clients in packages
---

# Testing

Integration tests use `@internal/test-harness`:

- `canUsePrisma()` — better-sqlite3 + workspace `prisma` CLI
- `createPrismaSqliteTestClient({ fragments })` — temp schema, `prisma generate`, `migrate diff` DDL, better-sqlite3 apply, cached clients per fragment set

```ts
describe.skipIf(!canUsePrisma())("my prisma store", () => {
  it("persists", async () => {
    const client = await createPrismaSqliteTestClient({
      fragments: [absolutePathToFragment],
    });
    // ...
    client.cleanup();
  });
});
```

Package unit tests import `../src`, never `dist/` or `@eristack/*` subpaths.