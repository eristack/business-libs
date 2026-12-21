---
name: rbac-adapters
description: >
  @eristack/access/rbac adapters: drizzle createRbacTables + createDrizzleRbacStore
  (pgsql/mysql/sqlite), express createRequirePermission, nest RbacModule +
  RbacGuard + RequirePermission, react useCan. Use when wiring RBAC persistence
  or HTTP/UI shells.
metadata:
  type: adapter
  library: '@eristack/access/rbac'
sources:
  - 'eristack/business-libs:packages/groups/access/docs/rbac/docs/adapters.md'
---

# RBAC adapters

```ts
import { createRbac } from "@eristack/access/rbac";
import { createRbacTables, createDrizzleRbacStore } from "@eristack/access/rbac/drizzle";
import { createRequirePermission } from "@eristack/access/rbac/express";
import { RequirePermission, RbacModule, RbacGuard } from "@eristack/access/rbac/nest";

const rbac = createRbac({
  store: createDrizzleRbacStore({ db, tables: createRbacTables("pgsql") }),
});

app.post(
  "/orders",
  requireAuth,
  createRequirePermission({ rbac, permission: "orders.create" }),
  handler,
);
```

```ts
import { Controller, Get, Patch, UseGuards } from "@nestjs/common";
import { RbacGuard, RequirePermission } from "@eristack/access/rbac/nest";

@Controller("orders")
@UseGuards(RbacGuard)
export class OrdersController {
  @Get()
  @RequirePermission("orders.read")
  list() {}
}
```

**Compose middleware** — auth first, then fine-grained permissions:

```ts
const requireOrdersRead = createRequirePermission({
  rbac,
  permission: "orders.read",
});
const requireOrdersCreate = createRequirePermission({
  rbac,
  permission: "orders.create",
});

app.get("/orders", requireAuth, requireOrdersRead, listOrders);
app.post("/orders", requireAuth, requireOrdersCreate, createOrder);

import { JwtAuthGuard } from "@eristack/access/jwt-auth/nest";
import { Controller, Patch, UseGuards } from "@nestjs/common";
import { RbacGuard, RequirePermission } from "@eristack/access/rbac/nest";

// Nest: stack JwtAuthGuard then RbacGuard on @RequirePermission handlers
@Controller("orders")
@UseGuards(JwtAuthGuard, RbacGuard)
export class OrdersWriteController {
  @Patch(":id")
  @RequirePermission("orders.update")
  update() {}
}
```

Permission naming: `@eristack/ai-knowledge` → `knowledge/rbac-permissions.md`.

- Drizzle dialect **`"pgsql"`**
- Express expects `req.subject` / `req.auth.subject`
- React: `useCan({ rbac, subject, permission })`

## Prisma

```ts
import { createPrismaRbacStore } from "@eristack/access/rbac/prisma";

const rbac = createRbac({ store: createPrismaRbacStore(prisma) });
// eristack-prisma schema sync @eristack/access/rbac/prisma/schema.postgresql.prisma --provider postgresql
```

