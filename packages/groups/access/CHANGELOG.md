Initial @eristack/access group package (replaces @eristack/rbac, abac, pbac, jwt-auth, oauth, api-key).

## 0.1.2

### Patch Changes

- 15b8c18: Fix Prisma adapters for Postgres integration tests: epoch-ms `BigInt` in jwt-auth fragment/stores; OAuth pending consume tolerates concurrent delete (`P2025`).
- f1e388a: Migrate jwt-auth, oauth, and rbac Drizzle/Prisma table artifacts to `@eristack/schema` definitions with committed generated outputs and provider-specific Prisma fragments.
- 3c36260: Prisma stores use `@eristack/prisma` ISO timestamp codecs on SQLite, an optional `provider` on the OAuth stores, UUID v7 fragment defaults, and no literal `null` for refresh `claims`. Cross-ORM SQLite integration tests cover both write directions and raw column shapes.
- a455416: Add Prisma 7 adapters and schema fragments for jwt-auth, oauth, and rbac (`/prisma` subpaths).
- 84dfc4f: Peer ranges accept NestJS 12, Drizzle ORM 0.45 and better-sqlite3 12/13 (verified against the monorepo dev versions).

## 0.1.1

### Patch Changes

- ddff135: Initial `@eristack/access` group package: `rbac`, `abac`, `pbac`, `jwt-auth`, `oauth`, and `api-key` subpaths (replaces six standalone service packages; backseat adapters stay temporarily on the group).
- 6ad3e8b: Nest RBAC, ABAC, and PBAC guards now use `@Inject(Reflector)` so constructor metadata survives tsup builds and Nest can resolve Reflector in production dist.
- 746fa69: Remove temporary rbac, abac, pbac, and jwt-auth `backseat` subpath exports (adapters on `@eristack/backseat/modules/*`).
- 0939c91: Drop the `@eristack/backseat` peer and dev dependency.
