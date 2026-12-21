import { describe, expect, it } from "vitest";
import { resolveAppDbDialect, redactDatabaseLocation } from "../src/index.js";

describe("resolveAppDbDialect", () => {
  it("prefers APP_DB_DIALECT", () => {
    expect(resolveAppDbDialect({ dialectEnv: "pgsql", databaseUrlEnv: "" })).toBe("pgsql");
  });

  it("infers pgsql from DATABASE_URL", () => {
    expect(
      resolveAppDbDialect({
        dialectEnv: "",
        databaseUrlEnv: "postgresql://user:secret@localhost:5432/app",
      }),
    ).toBe("pgsql");
  });

  it("defaults to sqlite", () => {
    expect(resolveAppDbDialect({ dialectEnv: "", databaseUrlEnv: "" })).toBe("sqlite");
  });
});

describe("redactDatabaseLocation", () => {
  it("masks postgres password", () => {
    const redacted = redactDatabaseLocation("postgresql://user:secret@host/db");
    expect(redacted).not.toContain("secret");
    expect(redacted).toContain("***");
  });

  it("leaves file paths unchanged", () => {
    expect(redactDatabaseLocation("/var/data/app.sqlite")).toBe("/var/data/app.sqlite");
  });
});