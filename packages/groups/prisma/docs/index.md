---
title: Overview
description: ORM-first Prisma boot, schema fragment composer, and shared transaction helpers for @eristack Prisma adapters
---

# @eristack/prisma

Prisma 7 companion to `@eristack/drizzle`: apps generate their own client once, compose published model fragments from `@eristack/*` packages, and wire `createPrisma*Store(prisma)` adapters that share table names with Drizzle.

| Subpath | Role |
| --- | --- |
| `@eristack/prisma` | `openPrisma`, dialect resolution, `runInTransaction`, Prisma error helpers |
| `@eristack/prisma/schema` | `composePrismaSchema`, `defineEristackPrismaConfig`, `eristack-prisma` CLI |

See [Getting started](./getting-started.md) and the cross-cutting guide in `@eristack/ai-knowledge` (`knowledge/prisma-adapters.md`).