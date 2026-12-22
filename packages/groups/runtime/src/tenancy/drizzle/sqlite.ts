import { existsSync, mkdirSync, unlinkSync } from "node:fs";
import path from "node:path";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import type { Database as SqliteDatabase } from "better-sqlite3";
import { parseTenantKey, type TenantKey } from "../core/keys.js";
import type { TenantStorage } from "../core/types.js";
import { assertMigrationsAreTenantSafe } from "./guard.js";

export type SqliteTenantHandle = {
  db: BetterSQLite3Database;
  sqlite: SqliteDatabase;
};

type SqliteConstructor = new (filename: string) => SqliteDatabase;

async function loadSqlite(): Promise<SqliteConstructor> {
  const imported = await import("better-sqlite3");
  const ctor =
    typeof imported === "function"
      ? imported
      : (imported as { default: SqliteConstructor }).default;
  return ctor as SqliteConstructor;
}

async function loadDrizzle(): Promise<
  typeof import("drizzle-orm/better-sqlite3")
> {
  return import("drizzle-orm/better-sqlite3");
}

async function loadMigrator(): Promise<
  typeof import("drizzle-orm/better-sqlite3/migrator")
> {
  return import("drizzle-orm/better-sqlite3/migrator");
}

function createKeyMutex() {
  const locks = new Map<string, Promise<void>>();
  return async function withLock<T>(
    key: string,
    fn: () => Promise<T>,
  ): Promise<T> {
    const prev = locks.get(key) ?? Promise.resolve();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    locks.set(
      key,
      prev.then(() => gate),
    );
    await prev;
    try {
      return await fn();
    } finally {
      release();
    }
  };
}

function applySqlitePragmas(sqlite: SqliteDatabase, wal: boolean): void {
  if (wal) sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
}

function journalCount(sqlite: SqliteDatabase): number {
  const table = sqlite
    .prepare(
      `SELECT name FROM sqlite_master WHERE type = 'table' AND name = '__drizzle_migrations'`,
    )
    .get() as { name: string } | undefined;
  if (!table) return 0;
  const row = sqlite
    .prepare(`SELECT count(*) AS n FROM __drizzle_migrations`)
    .get() as { n: number };
  return Number(row.n ?? 0);
}

function removeSqliteFiles(file: string): void {
  for (const suffix of ["", "-wal", "-shm"]) {
    const target = `${file}${suffix}`;
    if (existsSync(target)) unlinkSync(target);
  }
}

async function openHandle(
  filename: string,
  wal: boolean,
): Promise<SqliteTenantHandle> {
  const Database = await loadSqlite();
  const sqlite = new Database(filename);
  applySqlitePragmas(sqlite, wal);
  const { drizzle } = await loadDrizzle();
  return { db: drizzle(sqlite), sqlite };
}

export function sqliteFilePerTenant(opts: {
  dir: string;
  migrationsFolder: string;
}): TenantStorage<SqliteTenantHandle> {
  const withKeyLock = createKeyMutex();
  let migrationsSafe: Promise<void> | undefined;

  function fileFor(key: string): string {
    const parsed = parseTenantKey(key);
    return path.join(opts.dir, `${parsed}.sqlite`);
  }

  async function ensureMigrationsSafe(): Promise<void> {
    if (!migrationsSafe) {
      migrationsSafe = Promise.resolve().then(() => {
        assertMigrationsAreTenantSafe(opts.migrationsFolder);
      });
    }
    await migrationsSafe;
  }

  return {
    async connect(key) {
      parseTenantKey(key);
      mkdirSync(opts.dir, { recursive: true });
      return openHandle(fileFor(key), true);
    },

    async close(handle) {
      handle.sqlite.close();
    },

    async create(key) {
      parseTenantKey(key);
      mkdirSync(opts.dir, { recursive: true });
      const handle = await openHandle(fileFor(key), true);
      handle.sqlite.close();
    },

    async migrate(key) {
      parseTenantKey(key);
      await ensureMigrationsSafe();
      mkdirSync(opts.dir, { recursive: true });
      const handle = await openHandle(fileFor(key), true);
      try {
        const before = journalCount(handle.sqlite);
        const { migrate } = await loadMigrator();
        migrate(handle.db, { migrationsFolder: opts.migrationsFolder });
        const after = journalCount(handle.sqlite);
        return { applied: after - before };
      } finally {
        handle.sqlite.close();
      }
    },

    async drop(key) {
      parseTenantKey(key);
      removeSqliteFiles(fileFor(key));
    },

    async withLock<T>(key: TenantKey, fn: () => Promise<T>): Promise<T> {
      parseTenantKey(key);
      return withKeyLock(key, fn);
    },
  };
}

export function sqliteMemoryPerTenant(opts: {
  migrationsFolder: string;
}): TenantStorage<SqliteTenantHandle> & { dispose(): Promise<void> } {
  const databases = new Map<TenantKey, SqliteDatabase>();
  const withKeyLock = createKeyMutex();
  let migrationsSafe: Promise<void> | undefined;

  async function ensureMigrationsSafe(): Promise<void> {
    if (!migrationsSafe) {
      migrationsSafe = Promise.resolve().then(() => {
        assertMigrationsAreTenantSafe(opts.migrationsFolder);
      });
    }
    await migrationsSafe;
  }

  async function openMemory(key: TenantKey): Promise<SqliteDatabase> {
    const existing = databases.get(key);
    if (existing) return existing;
    const Database = await loadSqlite();
    const sqlite = new Database(":memory:");
    applySqlitePragmas(sqlite, false);
    databases.set(key, sqlite);
    return sqlite;
  }

  async function handleFor(key: string): Promise<SqliteTenantHandle> {
    const parsed = parseTenantKey(key);
    const sqlite = await openMemory(parsed);
    const { drizzle } = await loadDrizzle();
    return { db: drizzle(sqlite), sqlite };
  }

  return {
    async connect(key) {
      return handleFor(key);
    },

    async close() {
      // Keep the :memory: database alive so LRU eviction does not wipe tenant state.
    },

    async create(key) {
      const parsed = parseTenantKey(key);
      await openMemory(parsed);
    },

    async migrate(key) {
      const parsed = parseTenantKey(key);
      await ensureMigrationsSafe();
      const sqlite = await openMemory(parsed);
      const { drizzle } = await loadDrizzle();
      const db = drizzle(sqlite);
      const before = journalCount(sqlite);
      const { migrate } = await loadMigrator();
      migrate(db, { migrationsFolder: opts.migrationsFolder });
      const after = journalCount(sqlite);
      return { applied: after - before };
    },

    async drop(key) {
      const parsed = parseTenantKey(key);
      const sqlite = databases.get(parsed);
      if (sqlite) {
        sqlite.close();
        databases.delete(parsed);
      }
    },

    async withLock<T>(key: TenantKey, fn: () => Promise<T>): Promise<T> {
      parseTenantKey(key);
      return withKeyLock(key, fn);
    },

    async dispose() {
      for (const sqlite of databases.values()) {
        sqlite.close();
      }
      databases.clear();
    },
  };
}
