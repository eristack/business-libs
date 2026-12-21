# @eristack/payments

## 0.1.2

### Patch Changes

- a455416: Add Prisma payment-manager adapter (`@eristack/payments/payment-manager/prisma`) and published schema fragment matching Drizzle payment intent and gateway event tables.
- b929103: Migrate payment-manager Drizzle/Prisma table artifacts to `@eristack/schema` definitions with committed generated outputs and provider-specific Prisma fragments.
- 3c36260: Prisma payment-manager store: `@eristack/prisma` timestamp helpers, optional `provider`, SQLite cross-ORM tests; docs/skills for shareable sqlite and UUID v7.
- 84dfc4f: Peer ranges accept NestJS 12, Drizzle ORM 0.45 and better-sqlite3 12/13 (verified against the monorepo dev versions).

## 0.1.1

### Patch Changes

- 50670ed: Initial `@eristack/payments` group package: `@eristack/payments/payment-manager` subpaths (replaces `@eristack/payment-manager` in this monorepo; drops the backseat subpath).

## 0.1.0

Initial group package: `@eristack/payments/payment-manager` subpaths (replaces `@eristack/payment-manager` in this monorepo). Dropped `@eristack/payment-manager/backseat` per reorg D13.
