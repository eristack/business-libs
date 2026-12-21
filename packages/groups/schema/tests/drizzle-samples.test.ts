import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { generateDrizzleModule } from "../src/db/drizzle/index.js";
import { normalizeTable, normalizeTableSet } from "../src/db/index.js";
import { prefixAreaSets, irForDocNumber, irForJwtAuth } from "./coverage/manifest-areas.js";
import { manifestTableDefs } from "./coverage/manifest-tables.js";

const here = dirname(fileURLToPath(import.meta.url));
const samplesDir = join(here, "generated-samples");
const UPDATE = process.env.UPDATE_SAMPLES === "1";

const genOpts = {
  idColumn: { module: "../stubs/entity-id-drizzle.js", name: "entityIdColumn" },
  moneyAmountColumn: { module: "../stubs/money-drizzle.js", name: "moneyAmountColumn" },
} as const;

const samples = {
  "idempotency-records.ts": () =>
    generateDrizzleModule(
      normalizeTableSet(prefixAreaSets.idempotency!.set),
      genOpts,
    ),
  "jwt-auth-refresh-tokens.ts": () =>
    generateDrizzleModule(
      irForJwtAuth(false).filter((t) => t.name === "jwt_auth_refresh_tokens"),
      genOpts,
    ),
  "doc-number-sequence.ts": () =>
    generateDrizzleModule(
      irForDocNumber(false).filter((t) => t.name === "doc_number_sequences"),
      genOpts,
    ),
};

describe("committed drizzle samples", () => {
  for (const [file, build] of Object.entries(samples)) {
    it(file, () => {
      const fresh = build();
      const path = join(samplesDir, file);
      if (UPDATE) {
        writeFileSync(path, fresh, "utf8");
      }
      const committed = readFileSync(path, "utf8");
      expect(fresh).toBe(committed);
    });
  }
});

describe("json tsType in IR", () => {
  it("persists tsType from json({ tsType })", () => {
    const ir = normalizeTable(manifestTableDefs.jwt_auth_refresh_tokens);
    const claims = ir.columns.find((c) => c.propertyName === "claims");
    expect(claims?.tsType).toBe("Record<string, unknown>");
  });
});