import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { normalizeTable } from "../src/db/index.js";
import { manifestTableDefs, type ManifestTableName } from "./manifests/manifest-tables.js";

const here = dirname(fileURLToPath(import.meta.url));
const manifest = JSON.parse(
  readFileSync(join(here, "fixtures/baseline/manifest.json"), "utf8"),
) as Array<{ package: string; area: string; tables: string[] }>;

function demoToCanonical(area: string, rest: string): string {
  const prefixes: Record<string, string> = {
    oauth: "oauth_",
    rbac: "rbac_",
    "hash-chained-ledger": "hcl_",
    "qups-profile": "qups_",
    "qups-line-side": "qups_",
    valuations: "val_",
    "file-manager": "file_manager_",
    comms: "comms_",
    "payment-manager": "payment_manager_",
    epoch: "epoch_",
    idempotency: "idempotency_",
    outbox: "outbox_",
    store: "backseat_",
  };
  const prefix = prefixes[area];
  return prefix ? `${prefix}${rest}` : rest;
}

function resolveCanonical(area: string, tableName: string): ManifestTableName | undefined {
  const canonical = tableName.startsWith("app_demo_")
    ? demoToCanonical(area, tableName.slice("app_demo_".length))
    : tableName;
  return canonical in manifestTableDefs ? (canonical as ManifestTableName) : undefined;
}

describe("manifest table column coverage", () => {
  it("every manifest entry table is expressible", () => {
    const missing: string[] = [];
    for (const entry of manifest) {
      for (const tableName of entry.tables) {
        if (!resolveCanonical(entry.area, tableName)) {
          missing.push(`${entry.package}/${entry.area}:${tableName}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it("every definition normalizes without error", () => {
    for (const def of Object.values(manifestTableDefs)) {
      expect(() => normalizeTable(def)).not.toThrow();
    }
  });

  it("val_cost_layers IR round-trips via JSON", () => {
    const ir = normalizeTable(manifestTableDefs.val_cost_layers);
    expect(ir.primaryKey).toEqual([]);
    expect(ir.prismaIdentifier).toEqual(["keyId", "id"]);
    expect(ir.columns.every((c) => c.primaryKey === false)).toBe(true);
    expect(JSON.parse(JSON.stringify(ir))).toEqual(ir);
  });
});