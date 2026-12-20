import { describe, expect, it } from "vitest";
import {
  asInstant,
  compareInstant,
  equalTimestamp,
  instantOf,
  now,
  parseTimestamp,
  resetClock,
  setClock,
  TimestampGapError,
  TimestampOverlapError,
  TimestampParseError,
  timestampFromJSON,
  timestampToJSON,
  toLocalDateString,
  toLocalParts,
  validateTimestampJSON,
  wallOf,
  wallToInstantOnce,
  compareWall,
  compareWallDates,
  isWallInRange,
  sortWallClocks,
  addWallDays,
} from "../../src/timestamp/index.js";
import { Temporal } from "@js-temporal/polyfill";

describe("instant mode", () => {
  it("normalizes UTC instant", () => {
    const ts = instantOf("2026-08-22T02:30:00.000Z", "Asia/Jakarta");
    expect(ts.kind).toBe("instant");
    expect(ts.instant).toBe("2026-08-22T02:30:00Z");
    expect(ts.timezone).toBe("Asia/Jakarta");
  });

  it("rejects wall-local ISO passed to instantOf with TimestampParseError hint", () => {
    expect(() => instantOf("2026-09-24T12:00:00", "Asia/Jakarta")).toThrow(
      TimestampParseError,
    );
    try {
      instantOf("2026-09-24T12:00:00", "Asia/Jakarta");
    } catch (error) {
      expect(error).toBeInstanceOf(TimestampParseError);
      expect((error as TimestampParseError).message).toContain("wall local");
      expect((error as TimestampParseError).message).toContain("asInstant");
      expect((error as TimestampParseError).message).not.toContain(
        "Temporal.Instant requires",
      );
    }
  });

  it("normalizes offset input to Z", () => {
    const ts = instantOf("2026-08-22T09:30:00+07:00", "Asia/Jakarta");
    expect(ts.instant).toBe("2026-08-22T02:30:00Z");
  });

  it("derives local date in zone", () => {
    const ts = instantOf("2026-08-22T02:30:00.000Z", "Asia/Jakarta");
    expect(toLocalDateString(ts)).toBe("2026-08-22");
    expect(toLocalParts(ts).hour).toBe(9);
  });

  it("compares timeline order", () => {
    const a = instantOf("2026-01-01T00:00:00Z", "UTC");
    const b = instantOf("2026-01-02T00:00:00Z", "UTC");
    expect(compareInstant(a, b)).toBe(-1);
    expect(compareInstant(b, a)).toBe(1);
  });
});

describe("wall mode", () => {
  it("stores local without offset", () => {
    const ts = wallOf("2026-03-30T09:00:00", "Europe/Paris");
    expect(ts).toEqual({
      kind: "wall",
      local: "2026-03-30T09:00:00",
      timezone: "Europe/Paris",
    });
  });

  it("rejects Z in wall local", () => {
    expect(() => wallOf("2026-03-30T09:00:00Z", "Europe/Paris")).toThrow(
      TimestampParseError,
    );
  });

  it("wallToInstantOnce differs for winter vs summer same wall time", () => {
    const winter = wallOf("2026-01-06T09:00:00", "Europe/Paris");
    const summer = wallOf("2026-06-15T09:00:00", "Europe/Paris");
    const winterUtc = wallToInstantOnce(winter).instant;
    const summerUtc = wallToInstantOnce(summer).instant;
    expect(winterUtc).not.toBe(summerUtc);
    expect(toLocalParts(wallToInstantOnce(winter)).hour).toBe(9);
    expect(toLocalParts(wallToInstantOnce(summer)).hour).toBe(9);
  });

  it("compareWall orders civil time in the same zone", () => {
    const a = wallOf("2026-09-01", "Asia/Jakarta");
    const b = wallOf("2026-09-07", "Asia/Jakarta");
    expect(compareWall(a, b)).toBe(-1);
    expect(compareWall(b, a)).toBe(1);
    expect(compareWall(a, a)).toBe(0);
  });

  it("isWallInRange is inclusive on both ends", () => {
    const start = wallOf("2026-09-01", "Asia/Jakarta");
    const end = wallOf("2026-09-07", "Asia/Jakarta");
    const inside = wallOf("2026-09-04", "Asia/Jakarta");
    expect(isWallInRange(inside, start, end)).toBe(true);
    expect(isWallInRange(start, start, end)).toBe(true);
    expect(isWallInRange(end, start, end)).toBe(true);
    expect(isWallInRange(wallOf("2026-08-31", "Asia/Jakarta"), start, end)).toBe(
      false,
    );
  });

  it("compareWall rejects mixed timezones", () => {
    const jakarta = wallOf("2026-09-01", "Asia/Jakarta");
    const paris = wallOf("2026-09-01", "Europe/Paris");
    expect(() => compareWall(jakarta, paris)).toThrow(TimestampParseError);
  });

  it("compareWallDates is an alias for compareWall", () => {
    const a = wallOf("2026-09-01", "Asia/Jakarta");
    const b = wallOf("2026-09-07", "Asia/Jakarta");
    expect(compareWallDates(a, b)).toBe(-1);
  });

  it("sortWallClocks orders wall clocks in zone", () => {
    const mid = wallOf("2026-09-04", "Asia/Jakarta");
    const early = wallOf("2026-09-01", "Asia/Jakarta");
    const late = wallOf("2026-09-07", "Asia/Jakarta");
    expect(sortWallClocks([late, early, mid]).map((w) => w.local)).toEqual([
      early.local,
      mid.local,
      late.local,
    ]);
    expect(sortWallClocks([late, early, mid], "desc").map((w) => w.local)).toEqual([
      late.local,
      mid.local,
      early.local,
    ]);
  });

  it("addWallDays advances civil calendar without Date", () => {
    const invoiceDate = wallOf("2026-09-24", "Asia/Jakarta");
    expect(addWallDays(invoiceDate, 14)).toEqual({
      kind: "wall",
      local: "2026-10-08",
      timezone: "Asia/Jakarta",
    });
  });

  it("addWallDays crosses DST spring-forward in Europe", () => {
    const before = wallOf("2026-03-28", "Europe/Paris");
    expect(addWallDays(before, 1).local).toBe("2026-03-29");
  });
});

describe("DST property table — spring/fall boundaries", () => {
  const springForwardNy = [
    { local: "2025-03-09T01:30:00", ok: true },
    { local: "2025-03-09T02:30:00", gap: true },
    { local: "2025-03-09T03:30:00", ok: true },
  ] as const;

  for (const row of springForwardNy) {
    it(`America/New_York ${row.local}`, () => {
      const wall = wallOf(row.local, "America/New_York");
      if ("gap" in row && row.gap) {
        expect(() => wallToInstantOnce(wall)).toThrow(TimestampGapError);
        return;
      }
      expect(wallToInstantOnce(wall).instant).toMatch(/Z$/);
    });
  }

  const fallBackNy = [
    { local: "2026-11-01T00:30:00", ok: true },
    { local: "2026-11-01T01:30:00", overlap: true },
    { local: "2026-11-01T02:30:00", ok: true },
  ] as const;

  for (const row of fallBackNy) {
    it(`America/New_York fall ${row.local}`, () => {
      const wall = wallOf(row.local, "America/New_York");
      if ("overlap" in row && row.overlap) {
        expect(() => wallToInstantOnce(wall)).toThrow(TimestampOverlapError);
        const a = wallToInstantOnce(wall, { disambiguation: "earlier" });
        const b = wallToInstantOnce(wall, { disambiguation: "later" });
        expect(a.instant).not.toBe(b.instant);
        return;
      }
      expect(wallToInstantOnce(wall).instant).toMatch(/Z$/);
    });
  }

  const jakartaStable = [
    "2026-01-15T09:00:00",
    "2026-06-15T09:00:00",
    "2026-12-31T23:59:00",
  ] as const;

  for (const local of jakartaStable) {
    it(`Asia/Jakarta stable ${local}`, () => {
      const wall = wallOf(local, "Asia/Jakarta");
      const a = wallToInstantOnce(wall);
      const b = wallToInstantOnce(wall);
      expect(a.instant).toBe(b.instant);
    });
  }
});

describe("DST — America/New_York", () => {
  it("throws on spring-forward gap", () => {
    const gap = wallOf("2025-03-09T02:30:00", "America/New_York");
    expect(() => wallToInstantOnce(gap)).toThrow(TimestampGapError);
  });

  it("throws on fall-back overlap without disambiguation", () => {
    const overlap = wallOf("2026-11-01T01:30:00", "America/New_York");
    expect(() => wallToInstantOnce(overlap)).toThrow(TimestampOverlapError);
  });

  it("resolves overlap with disambiguation", () => {
    const overlap = wallOf("2026-11-01T01:30:00", "America/New_York");
    const earlier = wallToInstantOnce(overlap, { disambiguation: "earlier" });
    const later = wallToInstantOnce(overlap, { disambiguation: "later" });
    expect(earlier.instant).not.toBe(later.instant);
  });
});

describe("DST — Asia/Jakarta (no DST)", () => {
  it("resolves wall time consistently", () => {
    const ts = wallOf("2026-08-22T09:00:00", "Asia/Jakarta");
    const instant = wallToInstantOnce(ts);
    expect(toLocalParts(instant).hour).toBe(9);
  });
});

describe("wire JSON", () => {
  it("round-trips instant", () => {
    const ts = instantOf("2026-08-22T02:30:00Z", "UTC");
    const json = timestampToJSON(ts);
    expect(json).toEqual({
      kind: "instant",
      instant: "2026-08-22T02:30:00Z",
      timezone: "UTC",
    });
    expect(timestampFromJSON(json)).toEqual(ts);
  });

  it("round-trips wall", () => {
    const ts = wallOf("2026-09-15T00:00:00", "Europe/Paris");
    const json = timestampToJSON(ts);
    expect(json.kind).toBe("wall");
    expect(timestampFromJSON(json)).toEqual(ts);
  });

  it("parseTimestamp accepts wire JSON", () => {
    const parsed = parseTimestamp({
      kind: "instant",
      instant: "2026-08-22T02:30:00Z",
      timezone: "Asia/Jakarta",
    });
    expect(parsed.kind).toBe("instant");
  });

  it("validateTimestampJSON normalizes instant with offset", () => {
    const json = validateTimestampJSON({
      kind: "instant",
      instant: "2026-08-22T09:30:00+07:00",
      timezone: "Asia/Jakarta",
    });
    expect(json.instant).toBe("2026-08-22T02:30:00Z");
  });

  it("equalTimestamp distinguishes kinds", () => {
    const instant = instantOf("2026-08-22T02:30:00Z", "UTC");
    const wall = wallOf("2026-08-22T09:30:00", "Asia/Jakarta");
    expect(equalTimestamp(instant, instant)).toBe(true);
    expect(equalTimestamp(instant, wall)).toBe(false);
  });
});

describe("asInstant", () => {
  it("converts wall JSON to UTC fact", () => {
    const ts = asInstant(
      {
        kind: "wall",
        local: "2026-09-24T12:00:00",
        timezone: "Asia/Jakarta",
      },
      "Asia/Jakarta",
    );
    expect(ts.kind).toBe("instant");
    expect(ts.instant).toBe("2026-09-24T05:00:00Z");
    expect(ts.timezone).toBe("Asia/Jakarta");
  });

  it("passes instant JSON through instantOf", () => {
    const ts = asInstant(
      {
        kind: "instant",
        instant: "2026-08-22T02:30:00Z",
        timezone: "Asia/Jakarta",
      },
      "UTC",
    );
    expect(ts.instant).toBe("2026-08-22T02:30:00Z");
    expect(ts.timezone).toBe("Asia/Jakarta");
  });

  it("uses now(timezone) when input is undefined", () => {
    setClock(() => Temporal.Instant.from("2026-01-15T12:00:00Z"));
    expect(asInstant(undefined, "UTC").instant).toBe("2026-01-15T12:00:00Z");
    resetClock();
  });
});

describe("clock injection", () => {
  it("now() uses injected clock", () => {
    setClock(() => Temporal.Instant.from("2026-01-15T12:00:00Z"));
    expect(now("UTC").instant).toBe("2026-01-15T12:00:00Z");
    resetClock();
  });
});

describe("timezone validation", () => {
  it("rejects bare offset as timezone id", () => {
    expect(() => instantOf("2026-01-01T00:00:00Z", "+07:00")).toThrow();
  });
});
