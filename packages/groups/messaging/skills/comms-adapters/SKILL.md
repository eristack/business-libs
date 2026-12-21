---
name: comms-adapters
description: >
  @eristack/messaging/comms adapters: drizzle + prisma stores, express createCommsRouter —
  POST /send, GET /messages/:id, POST /webhooks/:vendor; Twilio x-twilio-webhook-url header.
metadata:
  type: adapters
  library: "@eristack/messaging/comms"
sources:
  - "eristack/business-libs:packages/groups/messaging/docs/comms/database.md"
  - "eristack/business-libs:packages/groups/messaging/docs/comms/webhooks.md"
---

# Comms adapters

## Drizzle store

```ts
import { createCommsTables, createDrizzleCommsStore } from "@eristack/messaging/comms/drizzle";

const tables = createCommsTables("pgsql", "comms");
const store = createDrizzleCommsStore({ db, tables });
```

## Prisma store

```ts
import { createPrismaCommsStore } from "@eristack/messaging/comms/prisma";
// eristack-prisma schema sync @eristack/messaging/comms/prisma/schema.sqlite.prisma
// eristack-prisma schema sync @eristack/messaging/comms/prisma/schema.postgresql.prisma --provider postgresql

const store = createPrismaCommsStore(prisma);
```

SQLite: Drizzle and Prisma share one file; iso timestamps via `@eristack/prisma` helpers; UUID v7 ids.

## Express

```ts
import express from "express";
import { createCommsRouter } from "@eristack/messaging/comms/express";

app.use(express.json());
app.use(
  "/comms/webhooks/twilio",
  express.urlencoded({ extended: false }),
  (req, _res, next) => {
    req.headers["x-twilio-webhook-url"] = process.env.TWILIO_WEBHOOK_PUBLIC_URL!;
    next();
  },
);
app.use("/comms", createCommsRouter({ hub }));
```

Require jwt-auth (or internal service auth) on `/comms/send` only.

