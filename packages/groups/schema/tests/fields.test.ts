import { describe, expect, it } from "vitest";
import { id, text, int, bigint, bool, timestamp, json, instant, wall } from "../src/index.js";

describe("field builders", () => {
  it("creates kinds with chained modifiers", () => {
    const field = id()
      .nullable()
      .unique()
      .column("custom_id")
      .describe("pk");
    expect(field._state.kind).toBe("id");
    expect(field._state.nullable).toBe(true);
    expect(field._state.unique).toBe(true);
    expect(field._state.sqlName).toBe("custom_id");
    expect(field._state.description).toBe("pk");
  });

  it("text maxLength", () => {
    expect(text({ maxLength: 64 })._state.maxLength).toBe(64);
  });

  it("timestamp modes", () => {
    expect(timestamp({ mode: "iso" })._state.mode).toBe("iso");
    expect(timestamp({ mode: "epoch-ms" })._state.mode).toBe("epoch-ms");
    expect(timestamp({ mode: "date" })._state.mode).toBe("date");
  });

  it("json phantom", () => {
    const f = json<{ a: number }>().nullable();
    expect(f._state.kind).toBe("json");
    expect(f._state.nullable).toBe(true);
  });

  it("json tsType option", () => {
    expect(json({ tsType: "Record<string, unknown>" })._state.tsType).toBe(
      "Record<string, unknown>",
    );
  });

  it("defaults on scalars", () => {
    expect(int().default(0)._state.default).toBe(0);
    expect(bool().default(true)._state.default).toBe(true);
    expect(bigint().default(1)._state.default).toBe(1);
    expect(text().default("x")._state.default).toBe("x");
  });

  it("primaryKey modifier", () => {
    expect(text().primaryKey()._state.primaryKey).toBe(true);
  });

  it("instant and wall groups", () => {
    expect(instant("posted")._state.logicalName).toBe("posted");
    expect(instant("posted")._state.nullable).toBe(false);
    expect(instant("posted").nullable()._state.nullable).toBe(true);
    expect(instant("posted").nullable().notNull()._state.nullable).toBe(false);
    expect(wall("opened", { timezoneColumn: "openedZone" })._state.options).toEqual({
      timezoneColumn: "openedZone",
    });
  });
});