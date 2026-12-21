import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { openPrisma, type PrismaClientLike } from "../src/index.js";

describe("openPrisma stub", () => {
  const dirs: string[] = [];

  afterEach(() => {
    while (dirs.length) {
      rmSync(dirs.pop()!, { recursive: true, force: true });
    }
  });

  it("constructs client with provided adapter", async () => {
    class StubClient implements PrismaClientLike {
      adapter?: unknown;
      constructor(options?: { adapter?: unknown }) {
        this.adapter = options?.adapter;
      }
      $transaction = async <T>(fn: (tx: PrismaClientLike) => Promise<T>) => fn(this);
      $disconnect = async () => {};
    }

    const opened = await openPrisma({
      PrismaClient: StubClient,
      dialect: "sqlite",
      url: ":memory:",
      adapter: { stub: true },
    });

    expect(opened.dialect).toBe("sqlite");
    expect((opened.prisma as StubClient).adapter).toEqual({ stub: true });
    await opened.close();
  });

  it("opens sqlite file with default path under cwd", async () => {
    class StubClient implements PrismaClientLike {
      $transaction = async <T>(fn: (tx: PrismaClientLike) => Promise<T>) => fn(this);
      $disconnect = async () => {};
    }

    const dir = mkdtempSync(path.join(tmpdir(), "open-prisma-"));
    dirs.push(dir);
    const file = path.join(dir, "nested", "app.sqlite");

    const opened = await openPrisma({
      PrismaClient: StubClient,
      dialect: "sqlite",
      url: file,
      adapter: {},
    });
    expect(opened.location).toBe(file);
    await opened.close();
  });
});