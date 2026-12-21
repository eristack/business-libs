---
title: Definisikan tabel sekali
description: Cara @eristack/schema mengubah satu definisi tabel TypeScript menjadi factory Drizzle bertipe dan fragment Prisma — dengan cek drift dan parity Postgres.
date: 2026-12-21
author: Eristack
---

Setiap package @eristack yang menyimpan data dulu menulis manual factory tabel Drizzle sekaligus menjaga fragment Prisma saudara. Bentuknya mirip, tetapi dua sumber berarti mudah selisih — terutama di kolom UUID, presisi timestamptz, dan nama indeks unik.

`@eristack/schema` memusatkan sumber kebenaran: Anda mendeskripsikan tabel sekali, menormalkan ke **TableIR**, lalu menjalankan generator yang mengeluarkan file TypeScript dan `.prisma` **yang dikomit**.

## 1. Definisikan tabel dalam TypeScript

```ts
import { defineTableSet, defineTable, id, text, int, timestamp } from "@eristack/schema/db";

export const tables = defineTableSet({
  area: "widgets",
  tableNameParam: { default: "app_widgets" },
  tables: {
    catalog: defineTable({
      name: "app_widgets",
      columns: {
        id: id().primaryKey(),
        sku: text({ maxLength: 64 }).unique(),
        qty: int().default(0),
        archivedAt: timestamp({ mode: "iso" }).nullable(),
      },
    }),
  },
});
```

Field builder tidak bergantung pada package lain. Mereka hanya menghasilkan IR — tanpa koneksi database saat definisi.

## 2. Arahkan codegen ke output Drizzle dan Prisma

```ts
// eristack-schema.config.ts
import { defineSchemaConfig } from "@eristack/schema/db";

export default defineSchemaConfig({
  outputs: [
    {
      definition: "./src/schema/widgets.schema.ts",
      drizzle: {
        out: "./src/generated/drizzle/tables.generated.ts",
        dialects: ["pgsql", "sqlite"],
      },
      prisma: {
        out: "./prisma/widgets.{provider}.prisma",
        providers: ["postgresql", "sqlite"],
      },
    },
  ],
});
```

**UUID v7** adalah default primary key: Drizzle mengeluarkan generator inline tanpa dependensi; Prisma memakai `@default(uuid(7))`. Berikan `idColumn` di konfigurasi drizzle hanya jika Anda ingin `@eristack/primitives/entity-id`.

## 3. Generate lalu komit

```bash
pnpm exec eristack-schema generate
```

Output Drizzle spesifik dialek (`createPgsql…`, `createMysql…`, `createSqlite…`) dengan tipe kolom literal yang dibutuhkan store. Output Prisma adalah fragment model per provider — `postgresql` dan `sqlite` di v0.1. **Prisma untuk MySQL tidak didukung**; Drizzle tetap mengeluarkan DDL mysql untuk aplikasi yang memerlukannya.

## 4. Pilih ORM di batas aplikasi

- **Drizzle (default di dokumentasi kami):** impor factory hasil generate ke `schema.ts` aplikasi dan lanjut memakai `openDrizzle`.
- **Prisma:** sinkronkan fragment dengan `eristack-prisma schema sync`, generate client, lalu sambungkan adapter `createPrisma*Store(prisma)`. `@eristack/prisma` menyelesaikan impor `schema.prisma` ke `schema.postgresql.prisma` atau `schema.sqlite.prisma` sesuai `--provider`.

Satu database memakai satu migrator. Parity **Postgres** diverifikasi terhadap URL langsung. Di **SQLite**, Drizzle dan Prisma berbagi satu file database dengan penyimpanan fisik identik (timestamp sebagai teks ISO atau integer milidetik persis seperti Drizzle menulis); aplikasi yang menyambung adapter better-sqlite3 sendiri harus memakai `timestampFormat: "unixepoch-ms"` — `openPrisma` sudah melakukannya. Verifikasi dengan `eristack-schema parity --sqlite`. **MySQL** hanya Drizzle.

## 5. Drift dan parity di CI

```bash
pnpm exec eristack-schema check
pnpm exec eristack-schema parity --url "$ERISTACK_PRISMA_TEST_PG_URL"
pnpm exec eristack-schema parity --sqlite
```

`check` gagal bila file generate basi. `parity` membandingkan DDL Postgres langsung bila URL tersedia; `--sqlite` memeriksa byte lintas ORM secara lokal. Di root monorepo, `pnpm exec eristack-schema check --workspace --root .` memindai setiap konfigurasi package.

## Yang tetap ditulis manual

Helper kolom primitif (money, codec wire timestamp), kolom baris QUPS yang disuntikkan, dan tabel yang membutuhkan jenis field yang belum ada di IR — semua itu tetap eksplisit di kode aplikasi dan tercantum di docs package.

Mulai dari [getting started @eristack/schema](/id/docs/schema/getting-started) dan [@eristack/prisma](/id/docs/prisma/getting-started) di situs ini.