import { cpSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { generateEntityId } from "@eristack/primitives/entity-id";
import { sql } from "drizzle-orm";
import { createEpoch } from "../../../src/epoch/index.js";
import {
  createDrizzleEpochStore,
  createEpochTables,
} from "../../../src/epoch/drizzle/index.js";
import { createDrizzleIdempotencyStore } from "../../../src/idempotency/drizzle/store.js";
import { createIdempotencyTables } from "../../../src/idempotency/drizzle/tables.js";
import { createOutbox } from "../../../src/outbox/index.js";
import {
  createDrizzleOutboxStore,
  createOutboxTables,
} from "../../../src/outbox/drizzle/index.js";
import {
  createBackseatDocumentTables,
  createDrizzleBackseatStore,
} from "../../../src/store/drizzle/index.js";
import { parseTenantKey } from "../../../src/tenancy/core/index.js";

export const FIXTURES = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "fixtures",
);

export function randomPrefix(): string {
  return `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}_`;
}

export function tempDir(prefix: string): string {
  return mkdtempSync(path.join(tmpdir(), prefix));
}

export function copyDir(src: string, dest: string): void {
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true });
}

export function removeDir(dir: string): void {
  rmSync(dir, { recursive: true, force: true });
}

type SqlDb = {
  execute?: (query: unknown) => Promise<unknown>;
  run?: (query: unknown) => unknown;
  all?: (query: unknown) => unknown;
};

export async function insertItem(
  db: SqlDb,
  dialect: "pgsql" | "sqlite",
  id: string,
  label: string,
): Promise<void> {
  const query = sql`insert into items (id, label) values (${id}, ${label})`;
  if (dialect === "pgsql") {
    await db.execute?.(query);
    return;
  }
  db.run?.(query);
}

export async function selectItems(
  db: SqlDb,
  dialect: "pgsql" | "sqlite",
): Promise<Array<{ id: string; label: string }>> {
  const query = sql`select id, label from items`;
  if (dialect === "pgsql") {
    const result = (await db.execute?.(query)) as
      | { rows?: Array<{ id: string; label: string }> }
      | Array<{ id: string; label: string }>;
    if (Array.isArray(result)) return result;
    return result?.rows ?? [];
  }
  return (db.all?.(query) as Array<{ id: string; label: string }>) ?? [];
}

export async function writeRuntimeAreas(
  db: SqlDb,
  dialect: "pgsql" | "sqlite",
  marker: string,
): Promise<void> {
  const epoch = createEpoch({
    store: createDrizzleEpochStore({
      db,
      tables: createEpochTables(dialect),
    }),
  });
  await epoch.bump(`scope-${marker}`);

  const idem = createDrizzleIdempotencyStore({
    db,
    tables: createIdempotencyTables(dialect),
  });
  await idem.claim({ key: `idem-${marker}`, requestHash: "h" });

  const outbox = createOutbox(
    createDrizzleOutboxStore({
      db,
      tables: createOutboxTables(dialect),
    }),
  );
  await outbox.enqueue({
    id: generateEntityId(),
    aggregateType: "order",
    aggregateId: marker,
    messageType: "created",
    payloadJson: "{}",
    idempotencyKey: `out-${marker}`,
  });

  const backseat = createDrizzleBackseatStore({
    db,
    tables: createBackseatDocumentTables(dialect),
    dialect,
  });
  await backseat.create("docs", { id: marker, label: marker });
}

export async function readRuntimeAreas(
  db: SqlDb,
  dialect: "pgsql" | "sqlite",
  marker: string,
): Promise<{
  epoch: number;
  idem: unknown;
  outbox: unknown;
  backseat: unknown;
}> {
  const epoch = createEpoch({
    store: createDrizzleEpochStore({
      db,
      tables: createEpochTables(dialect),
    }),
  });
  const idem = createDrizzleIdempotencyStore({
    db,
    tables: createIdempotencyTables(dialect),
  });
  const outbox = createDrizzleOutboxStore({
    db,
    tables: createOutboxTables(dialect),
  });
  const backseat = createDrizzleBackseatStore({
    db,
    tables: createBackseatDocumentTables(dialect),
    dialect,
  });
  return {
    epoch: await epoch.current(`scope-${marker}`),
    idem: await idem.get(`idem-${marker}`),
    outbox: await outbox.findByIdempotencyKey(`out-${marker}`),
    backseat: await backseat.get("docs", marker),
  };
}

export function tenantKey(raw: string) {
  return parseTenantKey(raw);
}
