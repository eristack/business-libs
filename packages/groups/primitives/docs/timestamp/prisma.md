---
title: Prisma adapter
description: "@eristack/primitives/timestamp/prisma — Prisma field lines and codecs aligned with Drizzle timestamp columns"
sidebar_position: 12
---

# Prisma adapter

`@eristack/primitives/timestamp/prisma` mirrors `@eristack/primitives/timestamp/drizzle` column names for Prisma models. No package fragment — compose app-owned models from generated lines.

```ts
import {
  instantFieldLines,
  wallFieldLines,
  toPrismaInstant,
  fromPrismaInstant,
} from "@eristack/primitives/timestamp/prisma";
```

## Field lines

```ts
instantFieldLines("postedAt", { dialect: "pgsql" }); // instant → DateTime + timezone String
instantFieldLines("postedAt", { dialect: "sqlite" }); // instant → String (ISO text)
wallFieldLines("dueAt"); // local + timezone both String
```

`@map` values match Drizzle: `posted_at_at`, `posted_at_timezone`, `due_at_local`, etc.

## Codecs

```ts
await prisma.document.create({
  data: {
    id,
    ...toPrismaInstant("postedAt", postedAt),
    ...toPrismaWall("dueAt", dueAt),
  },
});

const row = await prisma.document.findUnique({ where: { id } });
fromPrismaInstant("postedAt", row!);
fromPrismaWall("dueAt", row!);
```

Instant storage: use `dialect: "pgsql"` (or `"mysql"`) for `DateTime` on production; `sqlite` / integration tests use `String` to match Drizzle sqlite text columns.

Overview: [Adapters](./adapters.md) · Drizzle: [drizzle.md](./drizzle.md).