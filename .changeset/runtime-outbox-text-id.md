---
"@eristack/runtime": patch
---

Make `outbox_messages.id` an opaque text key on every dialect. This is a breaking type change for Postgres databases that still store the column as `uuid`; migrate with the SQL in [Upgrading outbox message ids](https://github.com/eristack/business-libs/blob/main/packages/groups/runtime/docs/outbox/getting-started.md#upgrading-outbox-message-ids).
