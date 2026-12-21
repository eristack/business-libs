import { describe, expect, it } from "vitest";
import {
  defineTable,
  defineTableSet,
  id,
  int,
  json,
  normalizeTable,
  normalizeTableSet,
  text,
  timestamp,
} from "../src/db/index.js";

describe("TableIR snapshots", () => {
  it("idempotency records with prefix template", () => {
    const set = defineTableSet({
      area: "idempotency",
      prefix: { param: "prefix", default: "idempotency" },
      tables: {
        records: defineTable({
          name: "{prefix}_records",
          columns: {
            storageKey: text({ maxLength: 512 }).primaryKey(),
            state: text({ maxLength: 32 }),
            requestHash: text({ maxLength: 64 }),
            responseJson: text().nullable(),
            errorMessage: text().nullable(),
            leaseExpiresAt: timestamp({ mode: "iso" }).nullable(),
            createdAt: timestamp({ mode: "iso" }),
            updatedAt: timestamp({ mode: "iso" }),
          },
          indexes: [
            { name: "{prefix}_records_key_uq", columns: ["storageKey"], unique: true },
          ],
        }),
      },
    });
    const ir = normalizeTableSet(set).tables.records;
    expect(ir).toMatchSnapshot();
  });

  it("jwt refresh tokens json + timestamp date", () => {
    const ir = normalizeTable(
      defineTable({
        name: "jwt_auth_refresh_tokens",
        columns: {
          id: id().primaryKey(),
          subject: text({ maxLength: 255 }),
          tokenHash: text({ maxLength: 64 }).unique(),
          familyId: text({ maxLength: 64 }),
          expiresAt: timestamp({ mode: "date" }),
          revokedAt: timestamp({ mode: "date" }).nullable(),
          createdAt: timestamp({ mode: "date" }),
          replacedByTokenId: text({ maxLength: 64 }).nullable(),
          claims: json<Record<string, unknown>>().nullable(),
        },
      }),
    );
    expect(ir).toMatchSnapshot();
  });

  it("doc-number sequence composite unique + default", () => {
    const ir = normalizeTable(
      defineTable({
        name: "doc_number_sequences",
        columns: {
          id: id().primaryKey(),
          formatId: text({ maxLength: 64 }),
          periodKey: text({ maxLength: 32 }),
          scope: text({ maxLength: 64 }).default(""),
          currentValue: int(),
          updatedAt: timestamp({ mode: "date" }),
        },
        indexes: [
          {
            name: "doc_number_sequences_format_period_scope_uidx",
            columns: ["formatId", "periodKey", "scope"],
            unique: true,
          },
        ],
      }),
    );
    expect(ir).toMatchSnapshot();
  });

  it("qups profile modifier kinds composite pk", () => {
    const ir = normalizeTable(
      defineTable({
        name: "qups_pricing_profile_modifier_kinds",
        columns: {
          profileId: text({ maxLength: 64 }),
          kind: text({ maxLength: 32 }),
        },
        primaryKey: ["profileId", "kind"],
      }),
    );
    expect(ir).toMatchSnapshot();
  });

  it("val_cost_layers no SQL primary key", () => {
    const ir = normalizeTable(
      defineTable({
        name: "val_cost_layers",
        noPrimaryKey: true,
        prismaIdentifier: ["keyId", "id"],
        columns: {
          keyId: text({ maxLength: 191 }),
          id: id(),
          sort: int(),
        },
      }),
    );
    expect(ir).toMatchSnapshot();
  });
});