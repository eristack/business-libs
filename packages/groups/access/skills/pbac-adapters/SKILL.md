---
name: pbac-adapters
description: >
  @eristack/access/pbac adapters: express createRequireBusinessPolicy (409 on deny),
  nest PbacModule + PbacGuard + RequireBusinessPolicy, react useBusinessPolicy.
  Use when wiring document software policies into HTTP/UI shells.
metadata:
  type: adapter
  library: '@eristack/access/pbac'
sources:
  - 'eristack/business-libs:packages/groups/access/docs/pbac/docs/adapters.md'
---

# PBAC adapters

```ts
import { createPbac, documents } from "@eristack/access/pbac";
import { createRequireBusinessPolicy } from "@eristack/access/pbac/express";
import { PbacModule, PbacGuard, RequireBusinessPolicy } from "@eristack/access/pbac/nest";

const pbac = createPbac();
pbac.registerPolicy({
  id: "order.transition",
  evaluate: documents.transitions("status", {
    draft: ["submit"],
    submitted: ["approve", "cancel"],
  }),
});

app.patch(
  "/orders/:id",
  createRequireBusinessPolicy({
    pbac,
    policyId: "order.transition",
    getInput: (req) => ({
      document: req.body,
      action: req.body.action,
    }),
  }),
  handler,
);
```

```ts
import { Controller, Patch, UseGuards } from "@nestjs/common";
import { PbacGuard, RequireBusinessPolicy } from "@eristack/access/pbac/nest";

@Controller("orders")
@UseGuards(PbacGuard)
export class OrdersController {
  @Patch(":id")
  @RequireBusinessPolicy("order.transition")
  transition() {}
}
```

Load document state in `getInput` / `PbacInputFactory`. Deny → **409** `{ error: { code: "POLICY_DENIED" } }`.

