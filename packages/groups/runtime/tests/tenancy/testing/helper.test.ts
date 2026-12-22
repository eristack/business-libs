import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { canUseBetterSqlite } from "@internal/test-harness";
import {
  fromSignedHeader,
  parseTenantKey,
} from "../../../src/tenancy/core/index.js";
import type { SqliteTenantHandle } from "../../../src/tenancy/drizzle/index.js";
import { createTestTenancy } from "../../../src/tenancy/testing/index.js";

const MIGRATIONS = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../drizzle/fixtures/migrations-sqlite",
);

type Ctx = SqliteTenantHandle & { key: string };

function insertItem(ctx: Ctx, id: string, label: string): void {
  ctx.sqlite.prepare("insert into items (id, label) values (?, ?)").run(id, label);
}

function selectItems(ctx: Ctx): Array<{ id: string; label: string }> {
  return ctx.sqlite.prepare("select id, label from items").all() as Array<{
    id: string;
    label: string;
  }>;
}

describe.skipIf(!canUseBetterSqlite())("createTestTenancy", () => {
  const opened: Array<{ close(): Promise<void> }> = [];

  afterEach(async () => {
    await Promise.all(opened.splice(0).map((tenancy) => tenancy.close()));
  });

  function open() {
    const tenancy = createTestTenancy<Ctx>({
      migrationsFolder: MIGRATIONS,
      build: (handle, key) => ({ ...handle, key }),
    });
    opened.push(tenancy);
    return tenancy;
  }

  it("isolates two tenants with real migrations", async () => {
    const tenancy = open();
    const acme = await tenancy.tenant("acme", async (ctx) => {
      insertItem(ctx, "1", "from-acme");
    });
    const beta = await tenancy.tenant("beta", async (ctx) => {
      insertItem(ctx, "1", "from-beta");
    });

    expect(selectItems(acme)).toEqual([{ id: "1", label: "from-acme" }]);
    expect(selectItems(beta)).toEqual([{ id: "1", label: "from-beta" }]);
    expect(acme.sqlite).not.toBe(beta.sqlite);
  });

  it("provisions once and runs the seed once", async () => {
    const tenancy = open();
    let seeds = 0;
    const seed = async (ctx: Ctx) => {
      seeds += 1;
      insertItem(ctx, "1", "seeded");
    };

    const first = await tenancy.tenant("acme", seed);
    const second = await tenancy.tenant("acme", seed);

    expect(seeds).toBe(1);
    expect(selectItems(first)).toEqual([{ id: "1", label: "seeded" }]);
    expect(selectItems(second)).toEqual([{ id: "1", label: "seeded" }]);
    expect(await tenancy.store.get(parseTenantKey("acme"))).toMatchObject({
      key: "acme",
      status: "active",
    });
  });

  it("signs headers that fromSignedHeader accepts", async () => {
    const tenancy = open();
    await tenancy.tenant("acme");
    const secret = "test-secret";
    const headers = tenancy.signedHeaders("acme", secret);
    const source = fromSignedHeader({ secret });
    expect(await source({ headers })).toBe("acme");
  });

  it("close leaves no open sqlite handles", async () => {
    const tenancy = createTestTenancy<Ctx>({
      migrationsFolder: MIGRATIONS,
      build: (handle, key) => ({ ...handle, key }),
    });
    const ctx = await tenancy.tenant("acme");
    expect(ctx.sqlite.prepare("select 1 as n").get()).toEqual({ n: 1 });
    await tenancy.close();
    expect(() => ctx.sqlite.prepare("select 1").get()).toThrow();
  });
});
