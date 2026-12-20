---
title: Database
description: file_manager_files table (Drizzle or Prisma) and how to store FileRef on entity rows.
---

# Database

## Drizzle (query-first)

`createFileManagerTables("pgsql")` creates **`file_manager_files`**:

| Column | Role |
| --- | --- |
| `id` | UUID primary key returned to clients |
| `status` | `pending` · `ready` · `deleted` |
| `namespace` | Logical bucket (`invoices`, `avatars`, …) |
| `owner_id` | Optional app subject (user id) |
| `ref_json` | Canonical [`FileRef`](../index.md) JSON |
| `client_upload_id` | Optional retry key (`UNIQUE` with `namespace`) |
| timestamps | audit + `ready_at` |

```ts
import {
  createDrizzleFileRecordStore,
  createFileManagerTables,
} from "@eristack/files/file-manager/drizzle";

const tables = createFileManagerTables("pgsql");
const store = createDrizzleFileRecordStore({ db, tables });
```

## Prisma (ORM-first)

```bash
pnpm add @eristack/files/file-manager/prisma @eristack/prisma
eristack-prisma schema sync @eristack/files/file-manager/prisma/schema.prisma
pnpm exec prisma generate
```

```ts
import { createPrismaFileRecordStore } from "@eristack/files/file-manager/prisma";

const store = createPrismaFileRecordStore(prisma);
```

Table and column names (`file_manager_files`, `client_upload_id`, `ref_json`, …) match the Drizzle adapter — migrate between ORMs without renames. App schema owns `generator` / `datasource`; this package ships model fragments only.

For app-owned models that embed a pointer, use `fileRefFieldLine()` / `fileRefPrismaHelpers()` from the same subpath (mirrors `fileRefColumnHelpers()` on Drizzle).

Production SQL stores: Drizzle or Prisma only — do not use `createMemoryFileRecordStore` outside unit tests.

## Entity columns (app-owned)

**Recommended:** FK to `file_manager_files.id` when you need list/delete/audit via the file API.

```ts
// Drizzle on your invoices table
attachmentFileId: text("attachment_file_id"),
```

**Embed pointer** when the row only needs a stable storage key + display name:

```ts
import type { FileRef } from "@eristack/files/file-manager";

attachmentRef: text("attachment_ref").$type<FileRef>(),
```

Persist with `serializeFileRef(ref)` or store `fileId` and resolve at read time.

### Rules

1. **Never** store only a presigned URL — it expires.
2. Store **`FileRef` or `fileId`**, then call `resolveDownloadUrl` for inline preview URLs or pass `{ downloadFilename }` for attachment downloads.
3. Money/doc fields stay string-first; file fields are **`FileRef` v1** JSON or UUID FK.

See `fileRefColumnHelpers()` in `@eristack/files/file-manager/drizzle` for to/from driver helpers.

