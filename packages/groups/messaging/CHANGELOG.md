# @eristack/messaging

## 0.1.2

### Patch Changes

- a455416: Add Prisma comms adapter (`@eristack/messaging/comms/prisma`) and published schema fragment matching Drizzle `comms_messages` / `comms_delivery_events`.
- b929103: Migrate comms Drizzle/Prisma table artifacts to `@eristack/schema` definitions with committed generated outputs and provider-specific Prisma fragments.
- 3c36260: Prisma comms store: `@eristack/prisma` timestamp helpers, optional `provider`, SQLite Drizzle byte parity and bidirectional cross-ORM tests; docs/skills for shareable sqlite and UUID v7.
- 84dfc4f: Peer ranges accept NestJS 12, Drizzle ORM 0.45 and better-sqlite3 12/13 (verified against the monorepo dev versions).

## 0.1.1

### Patch Changes

- 45c9f99: Initial `@eristack/messaging` group package: `@eristack/messaging/comms` and `@eristack/messaging/email-template` subpaths (replaces separate `@eristack/comms` and `@eristack/email-template` in this monorepo).

Initial group package consolidating `@eristack/comms` and `@eristack/email-template`.
