# @eristack/files

## 0.1.1

### Patch Changes

- 0939c91: Drop the `@eristack/backseat` peer and dev dependency.
- 6d44468: Remove temporary file-manager `backseat` subpaths; export `FileDuplicateClientUploadIdError` from `@eristack/files/file-manager`.
- 8eca091: Initial `@eristack/files` group package: `file-manager`, `pdf-render`, and `spreadsheet-render` subpaths (replaces the three standalone packages in this monorepo; `file-manager/backseat` stays temporarily on the group).

Initial group package consolidating `@eristack/file-manager`, `@eristack/pdf-render`, and `@eristack/spreadsheet-render`.
