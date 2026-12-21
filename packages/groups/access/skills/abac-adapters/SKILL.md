---
name: abac-adapters
description: >
  @eristack/access/abac adapters: express createRequirePolicy, nest AbacModule +
  AbacGuard + RequirePolicy + AbacContextFactory, react usePolicy. Use when
  wiring attribute policy checks into HTTP/UI shells.
metadata:
  type: adapter
  library: '@eristack/access/abac'
sources:
  - 'eristack/business-libs:packages/groups/access/docs/abac/docs/adapters.md'
---

# ABAC adapters

Load attributes in `getContext` / `AbacContextFactory` from your app stores.
Server must enforce; React `usePolicy` is UX only.

## Express

```ts
import { createRequirePolicy } from "@eristack/access/abac/express";

app.post(
  "/goods-receipts",
  requireAuth,
  createRequirePolicy({
    abac,
    policyId: "goods-receipt.book-value-limit",
    getContext: async (req) => ({
      subject: { id: req.auth!.subject!, attrs: await loadUserLimits(req.auth!.subject!) },
      resource: { type: "goods-receipt", attrs: { bookValueMinor: req.body.bookValueMinor } },
      action: "create",
    }),
  }),
  handler,
);
```

## Nest

```ts
import { AbacContextFactory, AbacGuard, AbacModule, RequirePolicy } from "@eristack/access/abac/nest";
import { Controller, Module, Post, UseGuards } from "@nestjs/common";

@Module({ imports: [AbacModule.forRoot({ abac })] })
export class AppModule {}

@Controller("goods-receipts")
@UseGuards(AbacGuard)
export class GoodsReceiptsController {
  @Post()
  @RequirePolicy("goods-receipt.book-value-limit")
  @AbacContextFactory((req) => ({ subject: { id: "u1" }, resource: {}, action: "create" }))
  create() {}
}
```

Guard order: auth → RBAC → ABAC → PBAC (409). See `docs/adapters.md`.

