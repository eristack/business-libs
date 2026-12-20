import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { sqliteTable, text } from "drizzle-orm/sqlite-core";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  canUseBetterSqlite,
  canUsePrisma,
  createPrismaSqliteTestClient,
  createTestSqliteDb,
  execSql,
} from "@internal/test-harness";
import { Money, Rounding } from "../../src/money/index.js";
import { moneyField, packMoney } from "../../src/money/drizzle/index.js";
import {
  fromPrismaMoney,
  moneyCurrencyFieldLines,
  moneyFieldLines,
  resetMoneyPersistenceConfig,
  toPrismaMoney,
} from "../../src/money/prisma/index.js";

function writeFragment(modelInner: string): string {
  const dir = mkdtempSync(path.join(tmpdir(), "primitives-money-prisma-"));
  const file = path.join(dir, "row.prisma");
  writeFileSync(
    file,
    `model EristackPrimitivesMoneyTestRow {
${modelInner}
  @@map("primitives_money_test_row")
}
`,
    "utf8",
  );
  return file;
}

describe("@eristack/primitives/money/prisma field lines", () => {
  beforeEach(() => {
    resetMoneyPersistenceConfig();
  });

  it("emits paired money columns with @map matching drizzle", () => {
    expect(moneyFieldLines("subtotal", { mode: "paired" })).toEqual([
      'subtotalAmount String @map("subtotal_amount")',
      'subtotalCurrency String @map("subtotal_currency")',
    ]);
  });

  it("emits amount-only and shared currency lines", () => {
    expect(moneyFieldLines("unitPrice", { mode: "amountOnly" })).toEqual([
      'unitPriceAmount String @map("unit_price_amount")',
    ]);
    expect(moneyCurrencyFieldLines("currency")).toEqual([
      'currency String @map("currency")',
    ]);
  });
});

describe("@eristack/primitives/money/prisma codecs", () => {
  beforeEach(() => {
    resetMoneyPersistenceConfig();
  });

  it("round-trips paired money with currency scale", () => {
    const total = Money.of("19.99", "USD").with(Rounding.currencyDefault());
    const row = toPrismaMoney("amount", total, { mode: "paired" });
    expect(row).toEqual({ amountAmount: "19.99", amountCurrency: "USD" });
    expect(fromPrismaMoney("amount", row, { mode: "paired" })?.isEqualTo(total)).toBe(
      true,
    );
  });

  it("round-trips amount-only with shared currency column", () => {
    const value = Money.of("50", "EUR");
    const packed = toPrismaMoney("lineNet", value, {
      mode: "amountOnly",
      expectCurrency: "EUR",
    });
    const row = { currency: "EUR", ...packed };
    expect(
      fromPrismaMoney("lineNet", row, { mode: "amountOnly" })?.isEqualTo(value),
    ).toBe(true);
  });
});

describe.skipIf(!canUsePrisma())("@eristack/primitives/money/prisma integration", () => {
  let client: Awaited<ReturnType<typeof createPrismaSqliteTestClient>>;

  afterEach(() => {
    client?.cleanup();
  });

  it("inserts and reads paired money on sqlite", async () => {
    const moneyLines = moneyFieldLines("subtotal", { mode: "paired" }).map(
      (line) => `  ${line}`,
    );
    const fragment = writeFragment(`  id String @id @map("id")
${moneyLines.join("\n")}`);

    client = await createPrismaSqliteTestClient({ fragments: [fragment] });
    const total = Money.of("99.50", "IDR").with(Rounding.currencyDefault());
    const id = "row_money_1";
    await client.prisma.eristackPrimitivesMoneyTestRow.create({
      data: { id, ...toPrismaMoney("subtotal", total, { mode: "paired" }) },
    });
    const row = await client.prisma.eristackPrimitivesMoneyTestRow.findUnique({
      where: { id },
    });
    expect(
      fromPrismaMoney("subtotal", row!, { mode: "paired" })?.isEqualTo(total),
    ).toBe(true);
  });

  describe.skipIf(!canUseBetterSqlite())("drizzle → prisma column parity", () => {
    it("reads money written by the Drizzle adapter", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "money-prisma-parity-"));
      const dbFile = path.join(dir, "parity.sqlite");
      const subtotal = moneyField("sqlite", "subtotal", { mode: "paired" });
      const table = sqliteTable("primitives_money_test_row", {
        id: text("id").primaryKey(),
        ...subtotal.columns,
      });
      const { db, sqlite, close } = createTestSqliteDb(dbFile);
      execSql(sqlite, [
        `CREATE TABLE primitives_money_test_row (
          id TEXT PRIMARY KEY,
          subtotal_amount TEXT NOT NULL,
          subtotal_currency TEXT NOT NULL
        )`,
      ]);
      const value = Money.of("12.34", "USD");
      await db.insert(table).values({
        id: "parity_1",
        ...packMoney("subtotal", value),
      });
      close();

      const moneyLines = moneyFieldLines("subtotal", { mode: "paired" }).map(
        (line) => `  ${line}`,
      );
      const fragment = writeFragment(`  id String @id @map("id")
${moneyLines.join("\n")}`);
      client = await createPrismaSqliteTestClient({
        fragments: [fragment],
        sqlitePath: dbFile,
        applySchema: false,
      });
      const row = await client.prisma.eristackPrimitivesMoneyTestRow.findUnique({
        where: { id: "parity_1" },
      });
      expect(
        fromPrismaMoney("subtotal", row!, { mode: "paired" })?.isEqualTo(value),
      ).toBe(true);
    });
  });
});