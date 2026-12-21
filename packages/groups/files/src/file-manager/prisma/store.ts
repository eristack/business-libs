import {
  fromPrismaTimestamp,
  isUniqueViolation,
  resolvePrismaProvider,
  toPrismaIsoTimestamp,
  type AppDbDialect,
  type PrismaClientLike,
} from "@eristack/prisma";
import { isFileUniqueViolation } from "../core/duplicate-upload.js";
import { parseFileRef, serializeFileRef } from "../core/file-ref.js";
import type { FileRecordStore, FileStatus, StoredFile } from "../core/types.js";

export type PrismaFileRecordStoreOptions = {
  provider?: AppDbDialect;
};

export type EristackFileManagerFileRow = {
  id: string;
  status: string;
  namespace: string;
  ownerId: string | null;
  clientUploadId: string | null;
  refJson: string;
  createdAt: string;
  updatedAt: string;
  readyAt: string | null;
};

export type EristackFileManagerFileDelegate = {
  findFirst(args: {
    where:
      | { id: string }
      | { namespace: string; clientUploadId: string }
      | { namespace?: string; status?: string };
    orderBy?: { createdAt: "desc" };
    take?: number;
    skip?: number;
  }): Promise<EristackFileManagerFileRow | null>;
  findMany(args: {
    where?: { namespace?: string; status?: string };
    orderBy?: { createdAt: "desc" };
    take?: number;
    skip?: number;
  }): Promise<EristackFileManagerFileRow[]>;
  create(args: {
    data: {
      id: string;
      status: string;
      namespace: string;
      ownerId: string | null;
      clientUploadId: string | null;
      refJson: string;
      createdAt: Date | string;
      updatedAt: Date | string;
      readyAt: Date | string | null;
    };
  }): Promise<EristackFileManagerFileRow>;
  update(args: {
    where: { id: string };
    data: Partial<{
      status: string;
      refJson: string;
      readyAt: Date | string | null;
      updatedAt: Date | string;
    }>;
  }): Promise<EristackFileManagerFileRow>;
};

export type FileManagerPrismaClient = PrismaClientLike & {
  eristackFileManagerFile: EristackFileManagerFileDelegate;
};

function isStoreUniqueViolation(err: unknown): boolean {
  return isUniqueViolation(err) || isFileUniqueViolation(err);
}

function rowFromPrisma(row: {
  id: string;
  status: string;
  namespace: string;
  ownerId: string | null;
  clientUploadId: string | null;
  refJson: string;
  createdAt: Date | string;
  updatedAt: Date | string;
  readyAt: Date | string | null;
}): EristackFileManagerFileRow {
  return {
    id: row.id,
    status: row.status,
    namespace: row.namespace,
    ownerId: row.ownerId,
    clientUploadId: row.clientUploadId,
    refJson: row.refJson,
    createdAt: fromPrismaTimestamp(row.createdAt) ?? "",
    updatedAt: fromPrismaTimestamp(row.updatedAt) ?? "",
    readyAt: fromPrismaTimestamp(row.readyAt),
  };
}

function rowToStored(row: EristackFileManagerFileRow): StoredFile {
  return {
    id: row.id,
    status: row.status as FileStatus,
    namespace: row.namespace,
    ownerId: row.ownerId ?? undefined,
    clientUploadId: row.clientUploadId ?? undefined,
    ref: parseFileRef(row.refJson),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    readyAt: row.readyAt ?? undefined,
  };
}

export function createPrismaFileRecordStore(
  prisma: FileManagerPrismaClient,
  options?: PrismaFileRecordStoreOptions,
): FileRecordStore {
  const provider = resolvePrismaProvider(prisma, options?.provider);
  const writeIso = (iso: string) => toPrismaIsoTimestamp(iso, provider);
  const writeIsoNullable = (iso: string | null | undefined) =>
    iso == null || iso === "" ? null : toPrismaIsoTimestamp(iso, provider);
  const now = () => new Date().toISOString();

  return {
    async findByClientUploadId(namespace, clientUploadId) {
      const row = await prisma.eristackFileManagerFile.findFirst({
        where: { namespace, clientUploadId },
      });
      return row ? rowToStored(rowFromPrisma(row)) : null;
    },

    async insert(record) {
      const createdAt = record.createdAt ?? now();
      const updatedAt = record.updatedAt ?? createdAt;
      try {
        const row = await prisma.eristackFileManagerFile.create({
          data: {
            id: record.id,
            status: record.status,
            namespace: record.namespace,
            ownerId: record.ownerId ?? null,
            clientUploadId: record.clientUploadId ?? null,
            refJson: serializeFileRef(record.ref),
            createdAt: writeIso(createdAt),
            updatedAt: writeIso(updatedAt),
            readyAt: writeIsoNullable(record.readyAt ?? null),
          },
        });
        return rowToStored(rowFromPrisma(row));
      } catch (err) {
        if (isStoreUniqueViolation(err)) throw err;
        throw err;
      }
    },

    async update(id, patch) {
      const current = await this.getById(id);
      if (!current) throw new Error(`File record not found: ${id}`);
      const updated: StoredFile = {
        ...current,
        ...patch,
        ref: patch.ref ?? current.ref,
        updatedAt: patch.updatedAt ?? now(),
      };
      const row = await prisma.eristackFileManagerFile.update({
        where: { id },
        data: {
          status: updated.status,
          refJson: serializeFileRef(updated.ref),
          readyAt: writeIsoNullable(updated.readyAt ?? null),
          updatedAt: writeIso(updated.updatedAt),
        },
      });
      return rowToStored(rowFromPrisma(row));
    },

    async getById(id) {
      const row = await prisma.eristackFileManagerFile.findFirst({ where: { id } });
      return row ? rowToStored(rowFromPrisma(row)) : null;
    },

    async list(input) {
      const where: { namespace?: string; status?: string } = {};
      if (input?.namespace) where.namespace = input.namespace;
      if (input?.status) where.status = input.status;
      const rows = await prisma.eristackFileManagerFile.findMany({
        where: Object.keys(where).length > 0 ? where : undefined,
        orderBy: { createdAt: "desc" },
        take: input?.limit ?? 100,
        skip: input?.offset ?? 0,
      });
      return rows.map((row) => rowToStored(rowFromPrisma(row)));
    },
  };
}