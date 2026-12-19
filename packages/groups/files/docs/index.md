---
title: "@eristack/files"
description: Group package for uploads, PDF drivers, and spreadsheet export — consume by subpath only.
---

# @eristack/files

Three members, one install. Import by subpath; there is no root export.

| Subpath | Purpose |
| --- | --- |
| `@eristack/files/file-manager` | S3 presign, FileRef, REST/Express/React |
| `@eristack/files/file-manager/*` | Drizzle, S3 driver, client, Zod, testing, **temporary** backseat |
| `@eristack/files/pdf-render` | `createPdfRenderer` driver seam |
| `@eristack/files/spreadsheet-render` | `workbookFromRows` + xlsx/csv drivers |

`@eristack/backseat/modules/file-manager` (+ `/store`) are **temporary** until `@eristack/backseat/modules/file-manager` (Pending 4b).

## Member docs

- [File manager](./file-manager/index.md)
- [PDF render](./pdf-render/index.md)
- [Spreadsheet render](./spreadsheet-render/index.md)

## Skills

```bash
pnpm dlx @tanstack/intent@latest load @eristack/files#file-manager-core
pnpm dlx @tanstack/intent@latest load @eristack/files#file-manager-adapters
pnpm dlx @tanstack/intent@latest load @eristack/files#pdf-render-core
pnpm dlx @tanstack/intent@latest load @eristack/files#spreadsheet-render-core
```