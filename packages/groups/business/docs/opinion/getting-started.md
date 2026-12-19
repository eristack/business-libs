---
title: Getting started
description: Opinionated ERP HTTP — install, mount Express routes, wire list + transition handlers.
---

# Getting started

Opinionated ERP HTTP — install, mount Express routes, wire list + transition handlers.

## Install

```bash
pnpm add @eristack/opinion @eristack/rest express
pnpm add @eristack/doc-transitions @eristack/pbac @eristack/data-grid @eristack/epoch
```

## Document route map

| Method | Path | Role |
| --- | --- | --- |
| `GET` | `/options` | Field metadata for forms + grid |
| `GET` | `/data-grid` | List `{ items, pageInfo, query }` |
| `GET` | `/:id` | Read one row |
| `POST` | `/` | Create |
| `PUT` | `/:id` | Full replace (rare) |
| `PATCH` | `/:id/:action` | Status transition (`post`, `submit`, …) |
| `DELETE` | `/:id` | Soft-delete / cancel |

Status actions match `@eristack/business/doc-transitions` preset graphs + `@eristack/access/pbac` policies.

## Express

```ts
import express from "express";
import { createDocumentRoutes, createOpinionRouter } from "@eristack/business/opinion";
import { mountOpinionRouter } from "@eristack/business/opinion/express";

const opinion = createOpinionRouter({
  routes: createDocumentRoutes({
    basePath: "/invoices",
    tags: ["invoices"],
    handlers: {
      list: async () => ({ status: 200, body: { items: [], pageInfo: {}, query: {} } }),
      transition: async (ctx) => {
        // pbac.authorize(..., { action: ctx.params.action, document })
        return { status: 204 };
      },
    },
  }),
});

const app = express();
app.use(express.json());
app.use("/api", mountOpinionRouter({ router: opinion, basePath: "/api" }));
```

## Rules

- Money, qty, dates: string-first types from `@eristack/primitives/money`, `@eristack/primitives/uom`, `@eristack/primitives/timestamp`.
- Status changes: **`PATCH /:id/:action` only** — not ambiguous `PUT`.
- Lists: wire `@eristack/runtime/data-grid` on the `list` handler; expose epoch via `@eristack/runtime/epoch`.
- Errors: unified JSON envelopes (`jsonError`, `CONFLICT_VERSION`) from `@eristack/runtime/rest` adapters.
- Typed clients: compose OpenAPI with `@eristack/business/opinion/openapi` + `mergeOpenApiDocuments`.

## Nest

```ts
import { OpinionModule } from "@eristack/business/opinion/nest";

OpinionModule.mount(app, { router: opinion, basePath: "/api/invoices" });
```

## OpenAPI

```ts
import { documentRoutesOpenApiDocument } from "@eristack/business/opinion/openapi";
import { docNumberFormatOpenApiDocument } from "@eristack/business/doc-number/rest";
import { mergeOpenApiDocuments } from "@eristack/runtime/rest";

const spec = mergeOpenApiDocuments(
  documentRoutesOpenApiDocument({ basePath: "/invoices" }),
  docNumberFormatOpenApiDocument("/doc-number"),
);
```

## Next

- [Route map](./route-map.md) — full path/param rules
- [OpenAPI compose](./openapi-compose.md) — multi-resource specs
- [Errors & epoch](./errors-and-epoch.md) — versioning and cache policy




