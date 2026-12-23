import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  formatResultTable,
  loadMatrixSet,
  parseMatrixArgs,
  selectCells,
} from "../scripts/matrix.mjs";
import { normalizeAnswers } from "../src/core/answers.js";
import { resolveAnswers } from "../src/core/resolve.js";
import { loadFixtureStandards } from "./helpers.js";
import { acceptedPairs, choiceIds } from "./support/option-pairs.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const answersPath = path.join(here, "matrix.answers.json");

type MatrixCell = { id: string; addAfter?: string[]; answers: Record<string, unknown> };

/** Accepted pairs that need no cell of their own, and why. */
const NOT_PAIRED: Array<(left: string, right: string) => boolean> = [
  // The costing method is one constant in the inventory module. Each method has one cell.
  (left, right) => left.startsWith("costing=") || right.startsWith("costing="),
  // API-only apps ignore the QA answer "none".
  (left, right) => left === "frontend=api-only" && right === "qa=none",
  // The gateway serves the API only, so there is no web page behind it to test.
  (left, right) => left === "gateway=vercel" && right === "qa=playwright",
];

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
    expect(doc.cells[22]?.addAfter).toEqual(["api-keys", "tenancy"]);
    expect(doc.cells[22]?.doctorAfterHttp).toBe(true);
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

  it("generates every pair of choices the resolver accepts in some cell", () => {
    const { decisions, standards } = loadFixtureStandards();
    const sets = ["phase1", "pairwise", "options-pairwise", "modules-options", "full-options"];
    const cells = sets.flatMap((set) => loadMatrixSet(set, { answersPath }).cells as MatrixCell[]);
    const generated = cells
      .filter((cell) => !cell.addAfter)
      .map((cell) => {
        const answers = normalizeAnswers(cell.answers, decisions, { useDefaults: true });
        expect(resolveAnswers(answers, decisions, standards).ok, cell.id).toBe(true);
        return choiceIds(answers);
      });

    const missing = acceptedPairs(decisions, standards)
      .map((pair) => pair.id.split(" + ") as [string, string])
      .filter(([left, right]) => !NOT_PAIRED.some((skip) => skip(left, right)))
      .filter(([left, right]) => !generated.some((ids) => ids.has(left) && ids.has(right)))
      .map((pair) => pair.join(" + "));
    expect(missing).toEqual([]);

    const costing = decisions.followUps.find((item) => item.id === "costing")!;
    for (const option of costing.options.filter((item) => item.offered)) {
      expect(
        generated.some((ids) => ids.has(`costing=${option.value}`)),
        option.value,
      ).toBe(true);
    }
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
