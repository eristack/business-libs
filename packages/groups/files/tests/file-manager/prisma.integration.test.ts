import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  canUseBetterSqlite,
  canUsePrisma,
  createPrismaSqliteTestClient,
  createTestSqliteDb,
  execSql,
} from "@internal/test-harness";
import { generateEntityId } from "@eristack/primitives/entity-id";
import { createFileRef } from "../../src/file-manager/core/file-ref.js";
import { createFileManager } from "../../src/file-manager/index.js";
import {
  createDrizzleFileRecordStore,
  createFileManagerTables,
} from "../../src/file-manager/drizzle/index.js";
import { createPrismaFileRecordStore } from "../../src/file-manager/prisma/index.js";
import {
  createMemoryStorageDriver,
  memoryPutViaPresignedUrl,
} from "../../src/file-manager/testing/index.js";

function rawIsoColumn(
  dbFile: string,
  table: string,
  column: string,
  whereCol: string,
  whereVal: string,
): unknown {
  const h = createTestSqliteDb(dbFile);
  const row = h.sqlite
    .prepare(`SELECT "${column}" FROM "${table}" WHERE "${whereCol}" = ? LIMIT 1`)
    .get(whereVal) as Record<string, unknown> | undefined;
  h.close();
  return row?.[column];
}

const FILE_MANAGER_FRAGMENT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../prisma/file-manager.sqlite.prisma",
);

const DDL = [
  `CREATE TABLE file_manager_files (
    id TEXT PRIMARY KEY,
    status TEXT NOT NULL,
    namespace TEXT NOT NULL,
    owner_id TEXT,
    ref_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    ready_at TEXT,
    client_upload_id TEXT
  )`,
  `CREATE UNIQUE INDEX file_manager_files_client_upload_uq
     ON file_manager_files (namespace, client_upload_id)`,
];

describe.skipIf(!canUsePrisma())("file-manager prisma integration", () => {
  let client: Awaited<ReturnType<typeof createPrismaSqliteTestClient>>;

  afterEach(() => {
    client?.cleanup();
  });

  it("persists metadata across presign and complete", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [FILE_MANAGER_FRAGMENT] });
    const driver = createMemoryStorageDriver();
    const files = createFileManager({
      driver,
      store: createPrismaFileRecordStore(client.prisma),
    });

    const session = await files.beginPresignedUpload({
      originalName: "prisma.txt",
      mimeType: "text/plain",
      sizeBytes: 4,
      namespace: "docs",
    });

    await memoryPutViaPresignedUrl(
      driver,
      session.uploadUrl,
      new TextEncoder().encode("data"),
      session.uploadHeaders,
    );

    const ready = await files.completeUpload({ fileId: session.fileId });
    expect(ready.status).toBe("ready");

    const listed = await files.listFiles({ namespace: "docs" });
    expect(listed).toHaveLength(1);
    expect(listed[0]?.id).toBe(session.fileId);
  });

  it("dedupes beginPresignedUpload by clientUploadId", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [FILE_MANAGER_FRAGMENT] });
    const files = createFileManager({
      driver: createMemoryStorageDriver(),
      store: createPrismaFileRecordStore(client.prisma),
    });
    const a = await files.beginPresignedUpload({
      originalName: "a.pdf",
      mimeType: "application/pdf",
      sizeBytes: 1,
      namespace: "inv",
      clientUploadId: "upload-intent-prisma-1",
    });
    const b = await files.beginPresignedUpload({
      originalName: "a.pdf",
      mimeType: "application/pdf",
      sizeBytes: 1,
      namespace: "inv",
      clientUploadId: "upload-intent-prisma-1",
    });
    expect(b.fileId).toBe(a.fileId);
  });

  it("parallel presign with the same clientUploadId yields one file id", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [FILE_MANAGER_FRAGMENT] });
    const files = createFileManager({
      driver: createMemoryStorageDriver(),
      store: createPrismaFileRecordStore(client.prisma),
    });
    const n = 12;
    const sessions = await Promise.all(
      Array.from({ length: n }, () =>
        files.beginPresignedUpload({
          originalName: "race.pdf",
          mimeType: "application/pdf",
          sizeBytes: 1,
          namespace: "race",
          clientUploadId: "race-upload-1",
        }),
      ),
    );
    const ids = new Set(sessions.map((s) => s.fileId));
    expect(ids.size).toBe(1);
  });

  describe.skipIf(!process.env.ERISTACK_PRISMA_TEST_PG_URL)(
    "drizzle → prisma on postgres",
    () => {
      it("reads files written by the Drizzle adapter in the same schema", async () => {
        client = await createPrismaSqliteTestClient({ fragments: [FILE_MANAGER_FRAGMENT] });
        const configText = readFileSync(
          path.join(client.dir, "prisma.config.ts"),
          "utf8",
        );
        const urlMatch = configText.match(/url: (\"(?:[^\"\\\\]|\\\\.)*\")/);
        expect(urlMatch).toBeTruthy();
        const pgUrl = JSON.parse(urlMatch![1]!) as string;
        const schemaName = new URL(pgUrl).searchParams.get("schema");
        expect(schemaName).toBeTruthy();

        const pg = await import("pg");
        const pool = new pg.default.Pool({
          connectionString: pgUrl,
          options: "-c timezone=UTC",
        });
        await pool.query(`SET search_path TO "${schemaName}"`);
        const { drizzle } = await import("drizzle-orm/node-postgres");
        const db = drizzle(pool);

        try {
          const tables = createFileManagerTables("pgsql");
          const driver = createMemoryStorageDriver();
          const drizzleFiles = createFileManager({
            driver,
            store: createDrizzleFileRecordStore({ db, tables }),
          });
          const session = await drizzleFiles.beginPresignedUpload({
            originalName: "pg-cross.txt",
            mimeType: "text/plain",
            sizeBytes: 1,
            namespace: "pg-cross",
            clientUploadId: "pg-cross-upload-1",
          });

          const prismaStore = createPrismaFileRecordStore(client.prisma);
          const byClient = await prismaStore.findByClientUploadId(
            "pg-cross",
            "pg-cross-upload-1",
          );
          expect(byClient?.id).toBe(session.fileId);
          expect(byClient?.status).toBe("pending");
        } finally {
          await pool.end();
        }
      });
    },
  );

  describe.skipIf(!canUseBetterSqlite())("sqlite cross-ORM parity", () => {
    it("drizzle write → prisma read (port + raw timestamps)", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "files-d2p-"));
      const dbFile = path.join(dir, "parity.sqlite");
      const drizzleHandle = createTestSqliteDb(dbFile);
      execSql(drizzleHandle.sqlite, DDL);

      const tables = createFileManagerTables("sqlite");
      const driver = createMemoryStorageDriver();
      const drizzleStore = createDrizzleFileRecordStore({ db: drizzleHandle.db, tables });
      const drizzleFiles = createFileManager({ driver, store: drizzleStore });
      const session = await drizzleFiles.beginPresignedUpload({
        originalName: "parity.txt",
        mimeType: "text/plain",
        sizeBytes: 3,
        namespace: "parity-ns",
        clientUploadId: "parity-client-1",
      });
      const drizzleRow = await drizzleStore.getById(session.fileId);
      drizzleHandle.close();

      client = await createPrismaSqliteTestClient({
        fragments: [FILE_MANAGER_FRAGMENT],
        sqlitePath: dbFile,
        applySchema: false,
      });
      const prismaStore = createPrismaFileRecordStore(client.prisma);
      const byClient = await prismaStore.findByClientUploadId("parity-ns", "parity-client-1");
      expect(byClient?.id).toBe(session.fileId);
      expect(byClient?.createdAt).toBe(drizzleRow!.createdAt);
      expect(
        rawIsoColumn(dbFile, "file_manager_files", "created_at", "id", session.fileId),
      ).toBe(drizzleRow!.createdAt);
      expect(
        rawIsoColumn(dbFile, "file_manager_files", "updated_at", "id", session.fileId),
      ).toBe(drizzleRow!.updatedAt);
    });

    it("prisma write → drizzle read", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "files-p2d-"));
      const dbFile = path.join(dir, "parity.sqlite");
      client = await createPrismaSqliteTestClient({
        fragments: [FILE_MANAGER_FRAGMENT],
        sqlitePath: dbFile,
      });
      const prismaStore = createPrismaFileRecordStore(client.prisma);
      const id = generateEntityId();
      await prismaStore.insert({
        id,
        status: "ready",
        namespace: "ns",
        ref: createFileRef({
          provider: "memory",
          bucket: "b",
          key: "k",
          mimeType: "text/plain",
          sizeBytes: 0,
          originalName: "x.txt",
        }),
      });

      const drizzleHandle = createTestSqliteDb(dbFile);
      const loaded = await createDrizzleFileRecordStore({
        db: drizzleHandle.db,
        tables: createFileManagerTables("sqlite"),
      }).getById(id);
      expect(loaded?.status).toBe("ready");
      drizzleHandle.close();
    });
  });
});