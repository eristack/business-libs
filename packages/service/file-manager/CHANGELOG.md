# @eristack/file-manager

## 0.1.5

### Patch Changes

- 598c6f6: Last release before the group-package migration. README now points to `@eristack/files/file-manager`.

## 0.1.4

### Patch Changes

- 301e021: Deprecate the /backseat subpath(s); they move with the group migration.

## 0.1.3

### Patch Changes

- 5c0ef3f: Remove `createMemoryStorageDriver`, `memoryPutViaPresignedUrl`, and `createMemoryFileRecordStore` from root export; use `@eristack/file-manager/testing` in tests.

## 0.1.2

### Patch Changes

- 1153779: `resolveDownloadUrl` no longer defaults `downloadFilename` to `originalName` — presigned GET URLs are inline-viewable by default. Pass `{ downloadFilename }` (or `GET …/download-url?downloadFilename=`) for attachment downloads. Client `getDownloadUrl` accepts the same options.

## 0.1.1

### Patch Changes

- 1e8a5a6: Optional `clientUploadId` per namespace with UNIQUE dedup on presign, complete, and server upload (Drizzle, memory, Backseat stores).

## 0.1.0

### Minor Changes

- fdf828b: Initial release: headless file uploads for TypeScript ERP apps.

  - **Core:** `createFileManager`, FileRef v1, presign → complete → download, server-side `uploadFromServer`, memory driver/store (tests only).
  - **S3:** `createS3StorageDriver` (AWS SDK v3 peers).
  - **Drizzle:** `file_manager_files` table + `createDrizzleFileRecordStore`.
  - **HTTP:** REST actions + `createFileManagerRouter` (Express).
  - **Client / React:** `uploadViaPresign`, dropzone, `FileManagerDevPanel`.
  - **Backseat:** `registerFileManagerBackseat`, memory + IndexedDB store factories (`@eristack/file-manager/backseat/store`).
  - **Tests:** core, REST, Express supertest, client, Zod, Drizzle integration, Backseat routes.
