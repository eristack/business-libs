# @eristack/files

## 0.1.2

### Patch Changes

- 401ec6f: Add Prisma file-manager adapter (`@eristack/files/file-manager/prisma`) and published schema fragment matching Drizzle `file_manager_files` including `client_upload_id` idempotency.
- b929103: Migrate file-manager Drizzle/Prisma table artifacts to `@eristack/schema` definitions with committed generated outputs and provider-specific Prisma fragments.
- 3c36260: Prisma file-manager store: `@eristack/prisma` timestamp helpers, optional `provider`, SQLite cross-ORM tests; docs/skills for shareable sqlite and UUID v7.
- 84dfc4f: Peer ranges accept NestJS 12, Drizzle ORM 0.45 and better-sqlite3 12/13 (verified against the monorepo dev versions).

## 0.1.1

### Patch Changes

- 0939c91: Drop the `@eristack/backseat` peer and dev dependency.
- 6d44468: Remove temporary file-manager `backseat` subpaths; export `FileDuplicateClientUploadIdError` from `@eristack/files/file-manager`.
- 8eca091: Initial `@eristack/files` group package: `file-manager`, `pdf-render`, and `spreadsheet-render` subpaths (replaces the three standalone packages in this monorepo; `file-manager/backseat` stays temporarily on the group).

Initial group package consolidating `@eristack/file-manager`, `@eristack/pdf-render`, and `@eristack/spreadsheet-render`.
