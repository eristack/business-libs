import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  openPrisma,
  resolveAppDbDialect,
  type AppDbDialect,
} from "@eristack/prisma";
import type { PrismaClientConstructor, PrismaClientLike } from "@eristack/prisma";
import { PrismaClient } from "../prisma/generated/client.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const dbRoot = path.resolve(here, "..");

/**
 * Generated delegates plus the structural `$transaction` package stores expect.
 * Prisma's overloaded `$transaction` is not assignable to `PrismaClientLike`.
 */
export type AppPrisma = Omit<PrismaClient, "$transaction"> & PrismaClientLike;

export type AppDatabaseBoot = {
  prisma: AppPrisma;
  dialect: AppDbDialect;
  location: string;
  close: () => Promise<void>;
};

function postgresUrl(): string | undefined {
  const raw = process.env.DATABASE_URL?.trim();
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    if (!url.username) {
      url.username = process.env.PGUSER?.trim() || process.env.USER?.trim() || "";
    }
    return url.toString();
  } catch {
    return raw;
  }
}

function migrate() {
  const result = spawnSync("node", ["scripts/migrate.mjs"], {
    cwd: dbRoot,
    encoding: "utf8",
    env: process.env,
    stdio: "inherit",
  });
  if (result.status !== 0) {
    throw new Error("prisma migrate deploy failed");
  }
}

export async function bootAppDatabase(
  sqlitePath = process.env.SQLITE_PATH,
): Promise<AppDatabaseBoot> {
  const dialect = resolveAppDbDialect();
  const file =
    sqlitePath?.trim() || path.join(process.cwd(), "data", "app.sqlite");
  if (dialect === "sqlite") {
    mkdirSync(path.dirname(file), { recursive: true });
    process.env.SQLITE_PATH = file;
  }
  migrate();
  const opened = await openPrisma({
    PrismaClient: PrismaClient as unknown as PrismaClientConstructor<AppPrisma>,
    dialect,
    url: dialect === "sqlite" ? file : postgresUrl(),
  });
  return {
    prisma: opened.prisma as AppPrisma,
    dialect: opened.dialect,
    location: opened.location,
    close: opened.close,
  };
}
