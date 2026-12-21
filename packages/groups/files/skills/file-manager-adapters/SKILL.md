---
name: file-manager-adapters
description: >
  @eristack/files/file-manager adapters: Drizzle tables/store, Prisma
  createPrismaFileRecordStore (sync schema.postgresql/sqlite.prisma), REST + express
  createFileManagerRouter, client uploadViaPresign, react FileUploadDropzone
  and FileManagerDevPanel. Use when wiring S3 uploads in API and Vite apps.
metadata:
  type: adapters
  library: "@eristack/files/file-manager"
sources:
  - "eristack/business-libs:packages/groups/files/docs/file-manager/getting-started.md"
  - "eristack/business-libs:packages/groups/files/docs/file-manager/database.md"
---

# File manager adapters

## Drizzle (production)

```ts
import {
  createDrizzleFileRecordStore,
  createFileManagerTables,
} from "@eristack/files/file-manager/drizzle";

const tables = createFileManagerTables("pgsql");
const store = createDrizzleFileRecordStore({ db, tables });
```

## Prisma (production)

```ts
import { createPrismaFileRecordStore } from "@eristack/files/file-manager/prisma";
// eristack-prisma schema sync @eristack/files/file-manager/prisma/schema.postgresql.prisma --provider postgresql

const store = createPrismaFileRecordStore(prisma);
```

SQLite Drizzle+Prisma interop: `@eristack/prisma` timestamp helpers; UUID v7 ids.

DDL lives in `schema/file-manager.schema.ts`; `tables.generated.ts` and `prisma/file-manager.*.prisma` are committed generator output. `file_manager_files` matches the Drizzle adapter (`client_upload_id` idempotency included). App entity columns: `fileRefFieldLine()` / `fileRefPrismaHelpers()`.

Production end-to-end (Postgres + S3 + Express + Vite): read
`packages/groups/files/docs/file-manager/wiring-production.md` after this skill.

## Express

```ts
import { createFileManagerRouter } from "@eristack/files/file-manager/express";

app.use("/files", createFileManagerRouter({ fileManager }));
```

Protect with your jwt/rbac middleware — library does not auth.

## Client presigned upload

```ts
import {
  createFileManagerClient,
  uploadViaPresign,
} from "@eristack/files/file-manager/client";

const client = createFileManagerClient({ baseUrl: "/files" });
const stored = await uploadViaPresign({ client, file, namespace: "invoices" });
```

## React dev UI

```tsx
import { FileManagerDevPanel } from "@eristack/files/file-manager/react";

<FileManagerDevPanel baseUrl="/files" namespace="dev" />;
```

## HTTP surface

See `docs/http.md`: `POST /uploads/presign`, `POST /uploads/complete`, `GET /:id/download-url` (inline by default; `?downloadFilename=` for attachment). Client: `getDownloadUrl(id, { downloadFilename })`.

## Zod

`@eristack/files/file-manager/zod` — `presignUploadBodySchema`, `completeUploadBodySchema`, `fileRefSchema`.

## Backseat (Horizon A)

```ts
import { registerFileManagerBackseat } from "@eristack/backseat/modules/file-manager"; // (deprecated, see docs)

registerFileManagerBackseat(api, { basePath: "/files" });
```

Memory blob driver + `fileManager.files` collection — not for production/Vercel.

