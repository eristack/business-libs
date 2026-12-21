---
title: File Manager
description: S3 uploads, presigned URLs, FileRef for Drizzle, REST and React dev tools.
---

# File manager (`@eristack/files/file-manager`)

Store blobs in **S3** (or a test memory driver), track metadata in **`file_manager_files`**, and persist **`FileRef`** JSON on your entities — not bare expiring URLs.

| Path | Use |
| --- | --- |
| `@eristack/files/file-manager` | `createFileManager`, `FileRef`, key helpers |
| `@eristack/files/file-manager/s3` | `createS3StorageDriver` |
| `@eristack/files/file-manager/drizzle` | tables + `createDrizzleFileRecordStore` |
| `@eristack/files/file-manager/prisma` | `createPrismaFileRecordStore` + schema fragment |
| `@eristack/files/file-manager/express` | `createFileManagerRouter` |
| `@eristack/files/file-manager/client` | presign + `uploadViaPresign` |
| `@eristack/files/file-manager/react` | dropzone + `FileManagerDevPanel` |
| `@eristack/backseat/modules/file-manager` | Horizon A `/files` on Backseat |
| `@eristack/backseat/modules/file-manager/store` | IndexedDB metadata (`createIndexedDbFileManagerStores`) |

Production: **Drizzle + Postgres + S3**. Memory driver/store is **tests and Backseat prototypes only**.

## Read order

1. [Getting started](./getting-started.md) — minimal three-file wiring  
2. [Concepts](./concepts.md) — FileRef, lifecycle, entity patterns  
3. [Production wiring](./wiring-production.md) — Postgres + S3 + Express + Vite  
4. [Security](./security.md) + [Production checklist](./production-checklist.md) before go-live  

Adapters: [HTTP](./http.md) · [Dev tools (React)](./dev-tools.md) · [Backseat](/docs/backseat/modules/file-manager)

