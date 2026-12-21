import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import pg from "pg";
import { generatePrismaFragment } from "../../src/db/prisma/index.js";
import {
  buildTableSetIr,
  prismaManifestAreas,
} from "../coverage/manifest-prisma-areas.js";
import {
  diffTableMetadata,
  fetchColumns,
  fetchIndexes,
  fetchPrimaryKey,
} from "./compare-pg-schemas.js";
import { KNOWN_DIFFS } from "./known-diffs.js";
import { prismaMigrateDiffScript } from "./helpers.js";

const here = dirname(fileURLToPath(import.meta.url));
const baselineRoot = join(here, "../fixtures/baseline");

const pgUrl =
  process.env.ERISTACK_PRISMA_TEST_PG_URL ?? "postgres://localhost:5432/eristack_prisma_pg";

function randomSchema(): string {
  return `parity_${Math.random().toString(36).slice(2, 10)}`;
}

async function applySql(client: pg.Client, schema: string, sql: string) {
  await client.query(`CREATE SCHEMA "${schema}"`);
  await client.query(`SET search_path TO "${schema}"`);
  await client.query(sql);
}

describe("prisma vs drizzle postgres DDL parity", () => {
  it.skipIf(!process.env.ERISTACK_PRISMA_TEST_PG_URL)(
    "manifest areas match baseline pgsql columns, keys, and indexes",
    async () => {
      const known = new Set(KNOWN_DIFFS.map((d) => d.table));
      const client = new pg.Client({ connectionString: pgUrl });
      await client.connect();

      const allDiffs: string[] = [];

      try {
        for (const area of prismaManifestAreas) {
          const ir = buildTableSetIr(area);
          const fragment = generatePrismaFragment(ir, {
            provider: "postgresql",
            modelNames: area.modelNames,
          });
          const prismaSchema = randomSchema();
          const drizzleSchema = randomSchema();
          const urlPrisma = new URL(pgUrl);
          urlPrisma.searchParams.set("schema", prismaSchema);
          const urlDrizzle = new URL(pgUrl);
          urlDrizzle.searchParams.set("schema", drizzleSchema);

          const prismaDdl = prismaMigrateDiffScript(
            fragment,
            "postgresql",
            urlPrisma.toString(),
          );
          await applySql(client, prismaSchema, prismaDdl);

          const baselineSql = readFileSync(
            join(baselineRoot, area.package, `${area.area}.pgsql.sql`),
            "utf8",
          );
          await applySql(client, drizzleSchema, baselineSql);

          for (const table of Object.values(ir.tables)) {
            if (known.has(table.name)) continue;
            const prismaMeta = {
              columns: await fetchColumns(client, prismaSchema, table.name),
              pk: await fetchPrimaryKey(client, prismaSchema, table.name),
              indexes: await fetchIndexes(client, prismaSchema, table.name),
            };
            const drizzleMeta = {
              columns: await fetchColumns(client, drizzleSchema, table.name),
              pk: await fetchPrimaryKey(client, drizzleSchema, table.name),
              indexes: await fetchIndexes(client, drizzleSchema, table.name),
            };
            allDiffs.push(...diffTableMetadata(table.name, prismaMeta, drizzleMeta));
          }

          await client.query(`DROP SCHEMA "${prismaSchema}" CASCADE`);
          await client.query(`DROP SCHEMA "${drizzleSchema}" CASCADE`);
        }
      } finally {
        await client.end();
      }

      expect(allDiffs).toEqual([]);
    },
    120_000,
  );
});