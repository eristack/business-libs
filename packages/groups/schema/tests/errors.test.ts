import { describe, expect, it } from "vitest";
import {
  SchemaDefinitionError,
  SchemaDefinitionErrorCode,
  defineTable,
  id,
  int,
  normalizeTable,
  normalizeTableSet,
  text,
  timestamp,
  instant,
} from "../src/db/index.js";

function expectCode(fn: () => unknown, code: string) {
  try {
    fn();
    expect.fail("expected throw");
  } catch (e) {
    expect(e).toBeInstanceOf(SchemaDefinitionError);
    expect((e as SchemaDefinitionError).code).toBe(code);
  }
}

describe("SchemaDefinitionError codes", () => {
  const cases: Array<{ code: string; label?: string; run: () => void }> = [
    {
      code: SchemaDefinitionErrorCode.EMPTY_TABLE,
      run: () => normalizeTable(defineTable({ name: "t", columns: {} })),
    },
    {
      code: SchemaDefinitionErrorCode.NON_SNAKE_CASE_SQL_NAME,
      run: () =>
        normalizeTable(
          defineTable({
            name: "t",
            columns: { id: text().column("BadName").primaryKey() },
          }),
        ),
    },
    {
      code: SchemaDefinitionErrorCode.DUPLICATE_SQL_NAME,
      run: () =>
        normalizeTable(
          defineTable({
            name: "t",
            columns: {
              a: text().column("same").primaryKey(),
              b: text().column("same"),
            },
          }),
        ),
    },
    {
      code: SchemaDefinitionErrorCode.UNKNOWN_COLUMN,
      run: () =>
        normalizeTable(
          defineTable({
            name: "t",
            columns: {
              a: text({ maxLength: 8 }),
              b: text({ maxLength: 8 }),
            },
            primaryKey: ["missing"],
          }),
        ),
    },
    {
      code: SchemaDefinitionErrorCode.BOTH_PRIMARY_KEY_MODES,
      run: () =>
        normalizeTable(
          defineTable({
            name: "t",
            columns: { id: id().primaryKey() },
            primaryKey: ["id"],
          }),
        ),
    },
    {
      code: SchemaDefinitionErrorCode.NULLABLE_PRIMARY_KEY,
      run: () =>
        normalizeTable(
          defineTable({
            name: "t",
            columns: { id: id().nullable().primaryKey() },
          }),
        ),
    },
    {
      code: SchemaDefinitionErrorCode.NO_PRIMARY_KEY,
      run: () =>
        normalizeTable(
          defineTable({
            name: "t",
            columns: { label: text() },
          }),
        ),
    },
    {
      code: SchemaDefinitionErrorCode.NO_PRIMARY_KEY_CONFLICT,
      label: "column pk",
      run: () =>
        normalizeTable(
          defineTable({
            name: "t",
            noPrimaryKey: true,
            prismaIdentifier: ["id"],
            columns: { id: id().primaryKey(), label: text() },
          }),
        ),
    },
    {
      code: SchemaDefinitionErrorCode.NO_PRIMARY_KEY_CONFLICT,
      label: "table pk",
      run: () =>
        normalizeTable(
          defineTable({
            name: "t",
            noPrimaryKey: true,
            prismaIdentifier: ["a"],
            columns: { a: text({ maxLength: 8 }), b: text({ maxLength: 8 }) },
            primaryKey: ["a", "b"],
          }),
        ),
    },
    {
      code: SchemaDefinitionErrorCode.NO_PRIMARY_KEY_NEEDS_PRISMA_IDENTIFIER,
      label: "omitted",
      run: () =>
        normalizeTable(
          defineTable({
            name: "t",
            noPrimaryKey: true,
            columns: { label: text() },
          }),
        ),
    },
    {
      code: SchemaDefinitionErrorCode.NO_PRIMARY_KEY_NEEDS_PRISMA_IDENTIFIER,
      label: "empty array",
      run: () =>
        normalizeTable(
          defineTable({
            name: "t",
            noPrimaryKey: true,
            prismaIdentifier: [],
            columns: { id: id(), label: text() },
          }),
        ),
    },
    {
      code: SchemaDefinitionErrorCode.PRISMA_IDENTIFIER_REQUIRES_NO_PRIMARY_KEY,
      run: () =>
        normalizeTable(
          defineTable({
            name: "t",
            prismaIdentifier: ["id"],
            columns: { id: id().primaryKey(), label: text() },
          }),
        ),
    },
    {
      code: SchemaDefinitionErrorCode.UNKNOWN_COLUMN,
      run: () =>
        normalizeTable(
          defineTable({
            name: "t",
            noPrimaryKey: true,
            prismaIdentifier: ["missing"],
            columns: { id: id() },
          }),
        ),
    },
    {
      code: SchemaDefinitionErrorCode.NULLABLE_PRIMARY_KEY,
      run: () =>
        normalizeTable(
          defineTable({
            name: "t",
            noPrimaryKey: true,
            prismaIdentifier: ["id"],
            columns: { id: text({ maxLength: 8 }).nullable() },
          }),
        ),
    },
    {
      code: SchemaDefinitionErrorCode.DUPLICATE_PROPERTY_NAME,
      run: () =>
        normalizeTable(
          defineTable({
            name: "t",
            noPrimaryKey: true,
            prismaIdentifier: ["id", "id"],
            columns: { id: id() },
          }),
        ),
    },
    {
      code: SchemaDefinitionErrorCode.MYSQL_INDEXED_TEXT_NEEDS_MAXLENGTH,
      run: () =>
        normalizeTable(
          defineTable({
            name: "t",
            columns: { slug: text().primaryKey() },
          }),
        ),
    },
    {
      code: SchemaDefinitionErrorCode.DEFAULT_VALUE_TYPE_MISMATCH,
      run: () =>
        normalizeTable(
          defineTable({
            name: "t",
            columns: { n: int().default("n" as unknown as number).primaryKey() },
          }),
        ),
    },
    {
      code: SchemaDefinitionErrorCode.DUPLICATE_INDEX_NAME,
      run: () =>
        normalizeTable(
          defineTable({
            name: "t",
            columns: {
              a: text({ maxLength: 8 }).primaryKey(),
              b: text({ maxLength: 8 }),
            },
            indexes: [
              { name: "ix", columns: ["a"], unique: true },
              { name: "ix", columns: ["b"], unique: true },
            ],
          }),
        ),
    },
    {
      code: SchemaDefinitionErrorCode.INVALID_TEMPLATE_PLACEHOLDER,
      run: () =>
        normalizeTable(defineTable({ name: "{bad}_t", columns: { id: id().primaryKey() } })),
    },
    {
      code: SchemaDefinitionErrorCode.DUPLICATE_PROPERTY_NAME,
      run: () =>
        normalizeTable(
          defineTable({
            name: "t",
            columns: {
              a: text({ maxLength: 8 }),
              b: text({ maxLength: 8 }),
            },
            primaryKey: ["a", "a"],
          }),
        ),
    },
    {
      code: SchemaDefinitionErrorCode.COLUMN_GROUP_DUPLICATE_COLUMN,
      run: () =>
        normalizeTable(
          defineTable({
            name: "t",
            columns: {
              id: id().primaryKey(),
              posted: instant("posted"),
              postedAt: text({ maxLength: 64 }),
            },
          }),
        ),
    },
    {
      code: SchemaDefinitionErrorCode.BOTH_TABLE_SET_NAMING_MODES,
      run: () =>
        normalizeTableSet({
          area: "x",
          prefix: { param: "p", default: "p" },
          tableNameParam: { default: "t" },
          tables: { t: defineTable({ name: "t", columns: { id: id().primaryKey() } }) },
        }),
    },
  ];

  it.each(cases)("$code $label", ({ code, run }) => {
    expectCode(run, code);
  });
});

describe("maxLength on non-text", () => {
  it("rejects maxLength on int via hacked state", () => {
    const bad = int();
    bad._state.maxLength = 10;
    expectCode(
      () =>
        normalizeTable(
          defineTable({
            name: "t",
            columns: { n: bad },
            primaryKey: ["n"],
          }),
        ),
      SchemaDefinitionErrorCode.MAX_LENGTH_ON_NON_TEXT,
    );
  });
});

describe("missing table set naming", () => {
  it("throws MISSING_TABLE_SET_NAMING_MODE", () => {
    expectCode(
      () =>
        normalizeTableSet({
          area: "x",
          tables: { t: defineTable({ name: "t", columns: { id: id().primaryKey() } }) },
        }),
      SchemaDefinitionErrorCode.MISSING_TABLE_SET_NAMING_MODE,
    );
  });
});

describe("timestamp default mismatch", () => {
  it("rejects iso default on epoch-ms", () => {
    expectCode(
      () =>
        normalizeTable(
          defineTable({
            name: "t",
            columns: {
              at: timestamp({ mode: "epoch-ms" }).default("2020" as unknown as number).primaryKey(),
            },
          }),
        ),
      SchemaDefinitionErrorCode.DEFAULT_VALUE_TYPE_MISMATCH,
    );
  });
});