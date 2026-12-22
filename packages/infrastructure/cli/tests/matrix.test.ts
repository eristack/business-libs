import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  formatResultTable,
  loadMatrixSet,
  parseMatrixArgs,
  selectCells,
} from "../scripts/matrix.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const answersPath = path.join(here, "matrix.answers.json");

describe("matrix cells", () => {
  it("loads the phase1 cells from tests/matrix.answers.json", () => {
    const doc = loadMatrixSet("phase1", { answersPath });
    expect(doc.cells.map((cell: { id: string }) => cell.id)).toEqual([
      "p1-express-drizzle-node",
      "p1-express-drizzle-vercel",
      "p1-document-defaults",
      "p2-tenancy-express-drizzle",
      "p2-gateway-vercel",
      "p2-express-prisma",
      "p2-express-drizzle-prisma-sibling",
      "p2-nest-drizzle-node",
      "p2-nest-drizzle-vercel",
      "p2-oauth-client-express-drizzle",
      "p2-magic-link-express-drizzle",
      "p2-api-keys-express-drizzle",
      "p2-abac-express-drizzle",
      "p2-react-express-drizzle",
      "p3-accounting-express-drizzle",
      "p2-react-backseat-first",
      "p3-inventory-fifo",
      "p3-inventory-moving-average",
      "p3-inventory-standard-cost",
      "p3-payments-express-drizzle",
      "add-tenancy",
      "add-accounting",
      "add-both",
      "p3-messaging-express-drizzle",
      "p3-files-express-drizzle",
      "p4-qa-react-express-drizzle",
    ]);
    expect(doc.cells[20]?.addAfter).toEqual(["tenancy"]);
    expect(doc.cells[21]?.addAfter).toEqual(["accounting"]);
    expect(doc.cells[22]?.addAfter).toEqual(["accounting", "tenancy"]);
    expect(doc.cells[22]?.doctor).toBe(true);
    expect(doc.cells[1]?.answers.deploy).toBe("vercel");
    expect(doc.cells[2]?.answers.archetype).toBe("document-erp");
    expect(doc.cells[3]?.answers.tenancy).toBe("schema-per-tenant");
    expect(doc.cells[4]?.answers.gateway).toBe("vercel");
    expect(doc.cells[7]?.answers.http).toBe("nest");
    expect(doc.cells[8]?.answers.deploy).toBe("vercel");
    expect(doc.cells[9]?.answers.signIn).toEqual(["oauth-client"]);
    expect(doc.cells[10]?.answers.signIn).toEqual(["magic-link"]);
    expect(doc.cells[11]?.answers.signIn).toEqual(["api-keys"]);
    expect(doc.cells[12]?.answers.authorization).toBe("rbac-abac");
    expect(doc.cells[13]?.answers.frontend).toBe("react");
    expect(doc.cells[14]?.answers.modules).toEqual(["documents", "accounting"]);
    expect(doc.cells[15]?.answers.buildOrder).toBe("backseat-first");
    expect(doc.cells[16]?.answers.modules).toEqual(["documents", "inventory"]);
    expect(doc.cells[16]?.answers.costing).toBe("fifo");
    expect(doc.cells[17]?.answers.costing).toBe("movingAverage");
    expect(doc.cells[18]?.answers.costing).toBe("standardCost");
    expect(doc.cells[19]?.answers.modules).toEqual(["documents", "payments"]);
    expect(doc.cells[23]?.answers.modules).toEqual(["documents", "messaging"]);
    expect(doc.cells[24]?.answers.modules).toEqual(["documents", "files"]);
    expect(doc.cells[25]?.answers.frontend).toBe("react");
    expect(doc.cells[25]?.answers.qa).toBe("playwright");
  });

  it("filters to a single cell id", () => {
    const doc = loadMatrixSet("phase1", { answersPath });
    expect(selectCells(doc, "p1-document-defaults")).toHaveLength(1);
    expect(() => selectCells(doc, "missing")).toThrow(/Unknown matrix cell/);
  });

  it("rejects an unknown set", () => {
    expect(() => loadMatrixSet("phase2", { answersPath })).toThrow(/Unknown matrix set/);
  });

  it("loads the pairwise module combination cells", () => {
    const doc = loadMatrixSet("pairwise", { answersPath });
    expect(doc.cells.map((cell: { id: string }) => cell.id)).toEqual([
      "pw-accounting-inventory",
      "pw-accounting-payments",
      "pw-accounting-messaging",
      "pw-accounting-files",
      "pw-inventory-payments",
      "pw-inventory-messaging",
      "pw-inventory-files",
      "pw-payments-messaging",
      "pw-payments-files",
      "pw-messaging-files",
      "pw-all-modules",
    ]);
    const optional = ["accounting", "inventory", "payments", "messaging", "files"] as const;
    const covered = new Set<string>();
    for (const cell of doc.cells as Array<{
      doctorAfterHttp?: boolean;
      answers: { http: string; orm: string; modules: string[]; costing?: string };
    }>) {
      expect(cell.answers.http).toBe("express");
      expect(cell.answers.orm).toBe("drizzle");
      expect(cell.answers.modules).toContain("documents");
      expect(cell.doctorAfterHttp).toBe(true);
      if (cell.answers.modules.includes("inventory")) {
        expect(cell.answers.costing).toBe("fifo");
      }
      const present = optional.filter((name) => cell.answers.modules.includes(name));
      for (let i = 0; i < present.length; i += 1) {
        for (let j = i + 1; j < present.length; j += 1) {
          covered.add(`${present[i]}+${present[j]}`);
        }
      }
    }
    for (let i = 0; i < optional.length; i += 1) {
      for (let j = i + 1; j < optional.length; j += 1) {
        expect(covered.has(`${optional[i]}+${optional[j]}`)).toBe(true);
      }
    }
    expect(doc.cells[10]?.answers.modules).toEqual([
      "documents",
      "accounting",
      "inventory",
      "payments",
      "messaging",
      "files",
    ]);
  });

  it("parses --set, --cell, and --json", () => {
    expect(parseMatrixArgs(["--set", "phase1", "--cell", "p1-express-drizzle-node", "--json"])).toEqual({
      set: "phase1",
      cell: "p1-express-drizzle-node",
      json: true,
      help: false,
    });
  });

  it("loads options-pairwise cells and covers every legal option pair", async () => {
    const { loadFixtureStandards } = await import("./helpers.js");
    const { resolveAnswers } = await import("../src/core/resolve.js");
    const { decisions, standards } = loadFixtureStandards();
    const doc = loadMatrixSet("options-pairwise", { answersPath });
    expect(doc.cells.map((cell: { id: string }) => cell.id)).toEqual([
      "op-01",
      "op-02",
      "op-03",
      "op-04",
      "op-05",
      "op-06",
      "op-07",
      "op-08",
      "op-09",
      "op-10",
      "op-11",
      "op-12",
    ]);
    for (const cell of doc.cells) {
      expect(cell.answers.modules).toEqual(["documents"]);
      const resolved = resolveAnswers(cell.answers, decisions, standards);
      expect(resolved.ok, cell.id).toBe(true);
    }

    const dims = [
      "http",
      "orm",
      "sibling",
      "tenancy",
      "gateway",
      "frontend",
      "buildOrder",
      "deploy",
      "signIn",
      "authorization",
    ] as const;
    const offered: Record<string, string[]> = {
      http: ["express", "nest"],
      orm: ["drizzle", "prisma"],
      sibling: ["none", "other"],
      tenancy: ["single", "schema-per-tenant"],
      gateway: ["none", "vercel"],
      frontend: ["api-only", "react"],
      buildOrder: ["backend-first", "backseat-first"],
      deploy: ["node", "vercel"],
      signIn: ["", "oauth-client", "magic-link", "api-keys"],
      authorization: ["rbac", "rbac-abac"],
    };
    const base = {
      archetype: "custom",
      http: "express",
      orm: "drizzle",
      sibling: "none",
      tenancy: "single",
      gateway: "none",
      frontend: "api-only",
      buildOrder: "backend-first",
      modules: ["documents"],
      signIn: [] as string[],
      authorization: "rbac",
      deploy: "node",
      project: {
        name: "pair",
        scope: null,
        extraLocales: [],
        gitInit: false,
        install: false,
      },
    };
    const valueOf = (answers: Record<string, unknown>, dim: string) => {
      if (dim === "signIn") {
        const list = Array.isArray(answers.signIn) ? answers.signIn : [];
        return list[0] ? String(list[0]) : "";
      }
      return String(answers[dim] ?? "");
    };
    const legal = new Set<string>();
    for (let i = 0; i < dims.length; i += 1) {
      for (let j = i + 1; j < dims.length; j += 1) {
        const left = dims[i]!;
        const right = dims[j]!;
        for (const a of offered[left]!) {
          for (const b of offered[right]!) {
            const answers = {
              ...base,
              [left]: left === "signIn" ? (a ? [a] : []) : a,
              [right]: right === "signIn" ? (b ? [b] : []) : b,
            };
            if (answers.signIn.includes("oauth-client")) {
              (answers as { oauthProviders?: string[] }).oauthProviders = ["google"];
            }
            const resolved = resolveAnswers(answers, decisions, standards);
            if (resolved.ok) legal.add(`${left}=${a}|${right}=${b}`);
          }
        }
      }
    }
    const covered = new Set<string>();
    for (const cell of doc.cells) {
      for (let i = 0; i < dims.length; i += 1) {
        for (let j = i + 1; j < dims.length; j += 1) {
          const left = dims[i]!;
          const right = dims[j]!;
          covered.add(
            `${left}=${valueOf(cell.answers, left)}|${right}=${valueOf(cell.answers, right)}`,
          );
        }
      }
    }
    const missing = [...legal].filter((pair) => !covered.has(pair)).sort();
    expect(missing).toEqual([]);
  });
});

describe("matrix result table", () => {
  it("prints a status table without running installs", () => {
    const table = formatResultTable([
      { id: "p1-express-drizzle-node", status: "green", detail: "" },
      { id: "p1-express-drizzle-vercel", status: "red", detail: "typecheck failed" },
    ]);
    expect(table).toContain("CELL");
    expect(table).toContain("p1-express-drizzle-node");
    expect(table).toContain("green");
    expect(table).toContain("p1-express-drizzle-vercel");
    expect(table).toContain("red");
    expect(table).toContain("typecheck failed");
    expect(table).toContain("1/2 green");
  });
});
