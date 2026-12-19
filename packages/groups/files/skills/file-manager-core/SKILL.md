---
name: file-manager-core
description: >
  Pure @eristack/files/file-manager: createFileManager, FileRef JSON for DB columns,
  presigned upload sessions, server uploadFromServer, resolveDownloadUrl (inline
  GET by default; pass downloadFilename for S3 attachment disposition),
  buildObjectKey. S3 via @eristack/files/file-manager/s3. Memory driver tests only.
metadata:
  type: core
  library: "@eristack/files/file-manager"
sources:
  - "eristack/business-libs:packages/groups/files/docs/file-manager/getting-started.md"
---

# File manager core

## Defaults

- **Production:** S3 driver + Drizzle `file_manager_files` — never `createMemory*` in prod.
- Persist **`fileId` or `FileRef`** on entities — not presigned URLs.
- Browser flow: `beginPresignedUpload` → PUT to S3 → `completeUpload`.
- **`resolveDownloadUrl(fileId)`** — inline preview (`<img src>`, PDF iframe). **`{ downloadFilename }`** — Save-as attachment via S3 `ResponseContentDisposition`.

## Minimal wiring

```ts
import { createFileManager } from "@eristack/files/file-manager";
import { createS3StorageDriver } from "@eristack/files/file-manager/s3";
import {
  createDrizzleFileRecordStore,
  createFileManagerTables,
} from "@eristack/files/file-manager/drizzle";

const fileManager = createFileManager({
  driver: createS3StorageDriver({ bucket, region }),
  store: createDrizzleFileRecordStore({
    db,
    tables: createFileManagerTables("pgsql"),
  }),
  keyPrefix: "prod/my-tenant",
});
```

## FileRef column

```ts
import { serializeFileRef, parseFileRef } from "@eristack/files/file-manager";
// column stores serializeFileRef(ref); read with parseFileRef(row.attachmentRef)
```

## Tests only

```ts
import {
  createMemoryStorageDriver,
  createMemoryFileRecordStore,
} from "@eristack/files/file-manager/testing";
```

Load `file-manager-adapters` for Express, client, React dev panel, and `@eristack/backseat/modules/file-manager` (deprecated, see docs) for Horizon A.

