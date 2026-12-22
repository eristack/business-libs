---
"@eristack/business": patch
---

Make `doc_number_formats.id` an opaque text key on every dialect. This is a breaking type change for Postgres databases that still store the column as `uuid`; migrate with the SQL in [Upgrading format ids](https://github.com/eristack/business-libs/blob/main/packages/groups/business/docs/doc-number/stores.md#upgrading-format-ids).
