import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { canUsePrisma, createPrismaSqliteTestClient } from "@internal/test-harness";
import {
  fromPrismaTimestamp,
  resolvePrismaProvider,
  resolvePrismaTimestampKind,
  toPrismaIsoTimestamp,
} from "../src/prisma-timestamp.js";

const here = dirname(fileURLToPath(import.meta.url));
const epochFrag = join(here, "../../schema/tests/fixtures/prisma/runtime/epoch.sqlite.prisma");

describe("prisma timestamp codecs", () => {
  it("maps iso strings to string on sqlite and Date on postgres", () => {
    expect(toPrismaIsoTimestamp("2024-01-02T03:04:05.000Z", "sqlite")).toBe(
      "2024-01-02T03:04:05.000Z",
    );
    expect(toPrismaIsoTimestamp("2024-01-02T03:04:05.000Z", "pgsql")).toEqual(
      new Date("2024-01-02T03:04:05.000Z"),
    );
  });

  it("normalises prisma read values to ISO strings", () => {
    const ms = 1_705_977_845_123;
    expect(fromPrismaTimestamp(ms)).toBe(new Date(ms).toISOString());
    expect(fromPrismaTimestamp(BigInt(ms))).toBe(new Date(ms).toISOString());
    expect(fromPrismaTimestamp(new Date("2024-01-02T03:04:05.000Z"))).toBe(
      "2024-01-02T03:04:05.000Z",
    );
  });

  it("resolvePrismaTimestampKind treats sqlite iso as string", () => {
    expect(
      resolvePrismaTimestampKind({} as never, { provider: "sqlite", mode: "iso" }),
    ).toBe("string");
    expect(
      resolvePrismaTimestampKind({} as never, { provider: "pgsql", mode: "iso" }),
    ).toBe("datetime");
  });
});

describe("resolvePrismaProvider on generated clients", () => {
  it.skipIf(!canUsePrisma())("reads prisma._activeProvider from the generated client", async () => {
    const { prisma, provider } = await createPrismaSqliteTestClient({ fragments: [epochFrag] });
    expect(resolvePrismaProvider(prisma)).toBe(provider === "sqlite" ? "sqlite" : "pgsql");
    await prisma.$disconnect();
  });
});