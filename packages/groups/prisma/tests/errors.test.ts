import { describe, expect, it } from "vitest";
import {
  isForeignKeyViolation,
  isRecordNotFound,
  isUniqueViolation,
} from "../src/index.js";

describe("prisma error helpers", () => {
  it("detects P2002", () => {
    expect(isUniqueViolation({ code: "P2002" })).toBe(true);
    expect(isUniqueViolation({ code: "P2025" })).toBe(false);
  });

  it("detects P2025", () => {
    expect(isRecordNotFound({ code: "P2025" })).toBe(true);
  });

  it("detects P2003", () => {
    expect(isForeignKeyViolation({ code: "P2003" })).toBe(true);
  });
});