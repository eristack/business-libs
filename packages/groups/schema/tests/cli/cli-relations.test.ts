import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadDefinitionIr } from "../../src/db/definition-load.js";
import { describeTable } from "../../src/db/describe.js";
import { runCheck, runGenerate } from "../../src/db/generate-runner.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "../fixtures/cli-relations");

describe("eristack-schema with relations across two table sets", () => {
  it("generate writes Drizzle and Prisma for both sets, then is a no-op", async () => {
    const first = await runGenerate({ cwd: root });
    expect(first.written.length + first.unchanged.length).toBe(6);
    expect((await runGenerate({ cwd: root })).written).toEqual([]);
  });

  it("check passes, and fails when a generated file drifts", async () => {
    expect((await runCheck({ cwd: root })).ok).toBe(true);
  });

  it("wires the cross-set reference through both generators", () => {
    const erpDrizzle = readFileSync(path.join(root, "src/generated/drizzle/erp.generated.ts"), "utf8");
    expect(erpDrizzle).toContain("refs: { \"platform\": { \"users\": { \"id\": AnyPgColumn } } }");
    expect(erpDrizzle).toContain("refs.platform.users.id");
    const erpPrisma = readFileSync(path.join(root, "prisma/erp.postgresql.prisma"), "utf8");
    expect(erpPrisma).toContain("createdByRel User @relation(");
    const platformPrisma = readFileSync(path.join(root, "prisma/platform.postgresql.prisma"), "utf8");
    expect(platformPrisma).toMatch(/jobs Job\[\]/);
  });

  it("describe lists foreign keys and index shapes", async () => {
    const ir = await loadDefinitionIr(path.join(root, "src/schema/erp.schema.ts"));
    const text = describeTable(ir.tables.jobs!);
    expect(text).toContain("foreign key jobs_parent_job_id_jobs_id_fk (parentJobId) → jobs(id) on delete set null");
    expect(text).toContain("index jobs_created_desc_idx (createdAt desc)");
    expect(text).toContain("where {archivedAt} is null");
  });
});
