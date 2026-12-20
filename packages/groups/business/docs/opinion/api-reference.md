---
title: API reference
---

# API reference

## Core

| Export | Description |
| --- | --- |
| `DOCUMENT_ROUTE_SPECS` | Canonical method/path/role table |
| `createDocumentRoutes(options)` | Build `RestRouteDef[]` from handlers |
| `createOpinionRouter({ routes })` | `RestRouter` instance |
| `DocumentRouteRole` | Role union type |
| `DocumentRouteHandlers` | Partial handler map |
| `CreateDocumentRoutesOptions` | `{ basePath, handlers, tags? }` |

## Express (`@eristack/business/opinion/express`)

| Export | Description |
| --- | --- |
| `mountOpinionRouter({ router, basePath })` | Express middleware |

## Nest (`@eristack/business/opinion/nest`)

| Export | Description |
| --- | --- |
| `OpinionModule.mount(httpServer, { router, basePath })` | Mount on Nest HTTP adapter |

## OpenAPI (`@eristack/business/opinion/openapi`)

| Export | Description |
| --- | --- |
| `documentRoutesOpenApiDocument({ basePath, tags? })` | OpenAPI 3.1 paths fragment |

## Imports

```ts
import { createDocumentRoutes, createOpinionRouter, DOCUMENT_ROUTE_SPECS } from "@eristack/business/opinion";
import { mountOpinionRouter } from "@eristack/business/opinion/express";
import { documentRoutesOpenApiDocument } from "@eristack/business/opinion/openapi";
```

