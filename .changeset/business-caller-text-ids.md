---
"@eristack/business": patch
---

Make caller-chosen `hcl_entries.id`, `qups_pricing_profiles.id`, and `val_cost_layers.id` opaque text keys on every dialect, and give `val_cost_layers` a primary key with a required unit cost. This is a breaking type change for Postgres databases that still store those columns as `uuid`; migrate with the SQL in the hash-chained-ledger, QUPS, and valuations upgrade notes.
