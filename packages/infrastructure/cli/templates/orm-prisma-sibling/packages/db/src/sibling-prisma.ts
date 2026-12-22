import {
  openPrisma,
  resolveAppDbDialect,
  type AppDbDialect,
} from "@eristack/prisma";
import type { PrismaClientConstructor, PrismaClientLike } from "@eristack/prisma";
import { PrismaClient } from "../prisma/generated/client.js";

type SiblingPrisma = Omit<PrismaClient, "$transaction"> & PrismaClientLike;

export type SiblingPrismaBoot = {
  prisma: SiblingPrisma;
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

/** Prisma sibling client on the same database the Drizzle primary migrates. */
export async function bootSiblingPrisma(
  sqlitePath = process.env.SQLITE_PATH,
): Promise<SiblingPrismaBoot> {
  const dialect = resolveAppDbDialect();
  const opened = await openPrisma({
    PrismaClient: PrismaClient as unknown as PrismaClientConstructor<SiblingPrisma>,
    dialect,
    url: dialect === "sqlite" ? sqlitePath : postgresUrl(),
  });
  return {
    prisma: opened.prisma as SiblingPrisma,
    dialect: opened.dialect,
    location: opened.location,
    close: opened.close,
  };
}

export async function readDocumentWithPrisma(id: string) {
  const sibling = await bootSiblingPrisma();
  try {
    return await sibling.prisma.eristackAppDocuments.findUnique({ where: { id } });
  } finally {
    await sibling.close();
  }
}
