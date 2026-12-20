import { describe, expect, it } from "vitest";
import {
  addPercents,
  fromBasisPoints,
  minusPercent,
  parsePercent,
  percentOf,
  PercentParseError,
  plusPercent,
  toBasisPoints,
  toPercentSymbol,
} from "../../src/percent/index.js";

describe("@eristack/primitives/percent", () => {
  it("minusPercent at 100 percent zeroes amount", () => {
    expect(minusPercent("250", parsePercent("100%"))).toBe("0");
  });

  it("addPercents sums ratios", () => {
    const combined = addPercents(parsePercent("5%"), parsePercent("2%"));
    expect(combined.ratio).toBe("0.07");
  });

  it("toPercentSymbol formats display", () => {
    expect(toPercentSymbol(parsePercent("11%"))).toBe("11%");
  });

  it("rejects empty and malformed percent strings", () => {
    expect(() => parsePercent("")).toThrow(/empty/i);
    expect(() => parsePercent("%")).toThrow(PercentParseError);
    expect(() => parsePercent("abc%")).toThrow(PercentParseError);
    expect(() => parsePercent("-5%")).toThrow(/negative/i);
    expect(() => parsePercent("NaN%")).toThrow(PercentParseError);
    expect(() => parsePercent("Infinity")).toThrow(PercentParseError);
    expect(() => parsePercent("Infinity%")).toThrow(PercentParseError);
    expect(() => parsePercent("0x10")).toThrow(PercentParseError);
  });

  it("rejects malformed PercentInput objects with PercentParseError", () => {
    expect(() => fromBasisPoints("")).toThrow(PercentParseError);
    expect(() => parsePercent({ kind: "ratio", value: "abc" })).toThrow(PercentParseError);
  });

  it("parses zero percent", () => {
    expect(parsePercent("0%").ratio).toBe("0");
    expect(percentOf("100", parsePercent("0%"))).toBe("0");
  });

  it("parses percent symbol and basis points", () => {
    expect(parsePercent("11%").ratio).toBe("0.11");
    expect(fromBasisPoints("1100").ratio).toBe("0.11");
    expect(toBasisPoints(parsePercent("11%"))).toBe("1100");
  });

  it("computes percentOf and plus/minus on strings", () => {
    const tax = parsePercent("10%");
    expect(percentOf("100", tax)).toBe("10");
    expect(plusPercent("100", tax)).toBe("110");
    expect(minusPercent("100", tax)).toBe("90");
  });
});

