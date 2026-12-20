---
title: Prisma
description: "UUID v7 Prisma field lines and row codecs matching entityIdColumn SQL names"
---

# Prisma

```ts
import {
  entityIdFieldLines,
  generatePrismaEntityId,
  toPrismaEntityId,
  fromPrismaEntityId,
} from "@eristack/primitives/entity-id/prisma";
```

## Field lines

```prisma
model Partner {
  id String @id @map("id")
}
```

```ts
entityIdFieldLines("id", { id: true });
entityIdFieldLines("partnerId", { sqlName: "partner_id", prismaName: "partnerId", id: true });
```

Use `String` for dialect-neutral UUID storage (same as Drizzle sqlite / char(36) semantics). **Do not** rely on database `gen_random_uuid()` — set ids in the app with `generatePrismaEntityId()` (UUID v7), matching `entityIdColumn` + `$defaultFn(() => generateEntityId())` in Drizzle.

## Codecs

```ts
const id = generatePrismaEntityId();
await prisma.partner.create({ data: { id: toPrismaEntityId(id) } });
fromPrismaEntityId(row.id); // parseEntityId — version 7 only
```

FK columns: same `entityIdFieldLines` without a generator default; validate inbound strings with `fromPrismaEntityId` before insert.

Drizzle: [drizzle.md](./drizzle.md).