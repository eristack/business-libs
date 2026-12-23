import { describe, expect, it } from "vitest";
import { NOT_OFFERED } from "../src/core/types.js";
import { resolveAnswers } from "../src/core/resolve.js";
import { loadFixtureStandards, resolveExample } from "./helpers.js";

describe("resolve", () => {
  const { decisions, standards } = loadFixtureStandards();

  it("accepts examples.minimal-api-express-drizzle", () => {
    const example = decisions.examples.find(
      (item) => item.id === "minimal-api-express-drizzle",
    );
    expect(example).toBeDefined();
    const answers = resolveExample(decisions, "minimal-api-express-drizzle");
    const result = resolveAnswers(answers, decisions, standards);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    for (const layer of example!.expect.layers ?? []) {
      expect(result.layers).toContain(layer);
    }
    for (const omitted of example!.expect.omitted ?? []) {
      expect(result.omitted).toContain(omitted);
    }
    expect(result.layers).toContain("deploy-node");
    expect(result.blueprint.answers.http).toBe("express");
    expect(result.blueprint.answers.orm.primary).toBe("drizzle");
  });

  it("accepts nest + drizzle + documents", () => {
    const answers = resolveExample(decisions, "minimal-api-express-drizzle");
    const result = resolveAnswers(
      { ...answers, http: "nest" },
      decisions,
      standards,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.layers).toContain("http-nest");
    expect(result.layers).not.toContain("http-express");
    expect(result.omitted).toContain("http-express");
    expect(result.blueprint.answers.http).toBe("nest");
  });

  it("resolves every example the way it says it does", () => {
    for (const example of decisions.examples) {
      const result = resolveAnswers(resolveExample(decisions, example.id), decisions, standards);
      expect(result.ok, example.id).toBe(example.expect.ok);
      if (result.ok) expect(result.layers, example.id).toEqual(example.expect.layers ?? result.layers);
      else expect(result.reason, example.id).toBe(example.expect.reason);
    }
  });

  it("refuses an app without the documents module", () => {
    const minimal = resolveExample(decisions, "minimal-api-express-drizzle");
    expect(resolveAnswers({ ...minimal, modules: [] }, decisions, standards)).toEqual({
      code: "CONSTRAINT_VIOLATED",
      ok: false,
      reason: "Every app in this CLI version includes the documents module.",
    });
    // A module that needs documents says why it does.
    expect(resolveAnswers({ ...minimal, modules: ["accounting"] }, decisions, standards)).toMatchObject({
      reason: "Accounting posts published documents and requires the documents module.",
    });
  });

  it("refuses optional modules on multi-tenant apps and next to a second ORM", () => {
    const minimal = resolveExample(decisions, "minimal-api-express-drizzle");
    const names: Record<string, string> = {
      accounting: "Accounting is",
      files: "Files is",
      inventory: "Inventory is",
      messaging: "Messaging is",
      payments: "Payments are",
    };
    for (const [module, subject] of Object.entries(names)) {
      const answers = {
        ...minimal,
        modules: ["documents", module],
        ...(module === "inventory" ? { costing: "fifo" } : {}),
      };
      expect(resolveAnswers(answers, decisions, standards).ok, module).toBe(true);
      expect(
        resolveAnswers({ ...answers, tenancy: "schema-per-tenant" }, decisions, standards),
      ).toEqual({
        code: "CONSTRAINT_VIOLATED",
        ok: false,
        reason: `${subject} offered on single-tenant apps in this CLI version.`,
      });
      expect(resolveAnswers({ ...answers, sibling: "other" }, decisions, standards)).toEqual({
        code: "CONSTRAINT_VIOLATED",
        ok: false,
        reason: `${subject} offered with one ORM in this CLI version.`,
      });
    }
  });

  it("offers schema-per-tenant Express Drizzle and the Vercel gateway", () => {
    const answers = resolveExample(decisions, "minimal-api-express-drizzle");
    const tenancy = resolveAnswers(
      { ...answers, tenancy: "schema-per-tenant" },
      decisions,
      standards,
    );
    expect(tenancy.ok).toBe(true);
    if (!tenancy.ok) return;
    expect(tenancy.layers).toContain("tenancy");
    expect(tenancy.layers).not.toContain("gateway-vercel");

    const gateway = resolveAnswers(
      {
        ...answers,
        tenancy: "schema-per-tenant",
        gateway: "vercel",
        deploy: "vercel",
      },
      decisions,
      standards,
    );
    expect(gateway.ok).toBe(true);
    if (!gateway.ok) return;
    expect(gateway.layers).toContain("tenancy");
    expect(gateway.layers).toContain("gateway-vercel");
  });

  it("offers nest + prisma sibling + react", () => {
    const example = decisions.examples.find(
      (item) => item.id === "nest-prisma-sibling",
    );
    expect(example?.expect.ok).toBe(true);
    const answers = resolveExample(decisions, "nest-prisma-sibling");
    const result = resolveAnswers(answers, decisions, standards);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.layers).toContain("frontend-react");
    expect(result.layers).toContain("http-nest");
    expect(result.layers).toContain("orm-prisma");
  });

  it("maps modules documents and accounting onto module layers", () => {
    const answers = resolveExample(decisions, "minimal-api-express-drizzle");
    const result = resolveAnswers(
      { ...answers, modules: ["documents", "accounting"] },
      decisions,
      standards,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.layers).toContain("module-documents");
    expect(result.layers).toContain("module-accounting");
  });

  it("offers React frontend on Express Drizzle", () => {
    const answers = resolveExample(decisions, "minimal-api-express-drizzle");
    const result = resolveAnswers(
      { ...answers, frontend: "react" },
      decisions,
      standards,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.layers).toContain("frontend-react");
    expect(result.omitted).not.toContain("apps/web");
  });

  it("rejects examples.conflict-gateway-without-tenancy", () => {
    const example = decisions.examples.find(
      (item) => item.id === "conflict-gateway-without-tenancy",
    );
    expect(example?.expect.ok).toBe(false);
    const answers = resolveExample(decisions, "conflict-gateway-without-tenancy");
    const result = resolveAnswers(answers, decisions, standards);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe("CONSTRAINT_VIOLATED");
    expect(result.reason).toBe(example?.expect.reason);
  });

  it("rejects gateway vercel with deploy node", () => {
    const answers = resolveExample(decisions, "minimal-api-express-drizzle");
    const result = resolveAnswers(
      {
        ...answers,
        tenancy: "schema-per-tenant",
        gateway: "vercel",
        deploy: "node",
      },
      decisions,
      standards,
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe("CONSTRAINT_VIOLATED");
    expect(result.reason).toMatch(/Vercel gateway/i);
  });

  it("rejects backseat-first with api-only", () => {
    const answers = resolveExample(decisions, "minimal-api-express-drizzle");
    const result = resolveAnswers(
      { ...answers, frontend: "api-only", buildOrder: "backseat-first" },
      decisions,
      standards,
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe("CONSTRAINT_VIOLATED");
    expect(result.reason).toMatch(/Backseat-first/i);
  });

  it("rejects schema-per-tenant with Prisma", () => {
    const answers = resolveExample(decisions, "minimal-api-express-drizzle");
    const result = resolveAnswers(
      { ...answers, orm: "prisma", tenancy: "schema-per-tenant" },
      decisions,
      standards,
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe("CONSTRAINT_VIOLATED");
    expect(result.reason).toBe(
      "Schema-per-tenant is offered on Drizzle in this CLI version.",
    );
  });

  it("fills YAML defaults when useDefaults is true", () => {
    const answers = resolveExample(decisions, "minimal-api-express-drizzle");
    expect(answers.http).toBe("express");
    const result = resolveAnswers(
      { ...answers, deploy: "vercel" },
      decisions,
      standards,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.layers).toContain("deploy-vercel");
  });

  it("offers Backseat-first on React", () => {
    const answers = resolveExample(decisions, "minimal-api-express-drizzle");
    const result = resolveAnswers(
      { ...answers, frontend: "react", buildOrder: "backseat-first" },
      decisions,
      standards,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.layers).toContain("frontend-react");
    expect(result.layers).toContain("buildorder-backseat-first");
  });

  it("maps modules documents and inventory onto module layers with costing", () => {
    const answers = resolveExample(decisions, "minimal-api-express-drizzle");
    const result = resolveAnswers(
      { ...answers, modules: ["documents", "inventory"], costing: "fifo" },
      decisions,
      standards,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.layers).toContain("module-documents");
    expect(result.layers).toContain("module-inventory");
    expect(result.blueprint.answers.costing).toBe("fifo");
  });

  it("maps modules documents and payments onto module layers", () => {
    const answers = resolveExample(decisions, "minimal-api-express-drizzle");
    const result = resolveAnswers(
      { ...answers, modules: ["documents", "payments"] },
      decisions,
      standards,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.layers).toContain("module-documents");
    expect(result.layers).toContain("module-payments");
  });

  it("maps modules documents and messaging onto module layers", () => {
    const answers = resolveExample(decisions, "minimal-api-express-drizzle");
    const result = resolveAnswers(
      { ...answers, modules: ["documents", "messaging"] },
      decisions,
      standards,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.layers).toContain("module-messaging");
  });

  it("maps modules documents and files onto module layers", () => {
    const answers = resolveExample(decisions, "minimal-api-express-drizzle");
    const result = resolveAnswers(
      { ...answers, modules: ["documents", "files"] },
      decisions,
      standards,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.layers).toContain("module-files");
  });

  it("offers the QA layer on React and omits it by default", () => {
    const answers = resolveExample(decisions, "minimal-api-express-drizzle");
    const react = resolveAnswers(
      { ...answers, frontend: "react" },
      decisions,
      standards,
    );
    expect(react.ok).toBe(true);
    if (!react.ok) return;
    expect(react.layers).toContain("frontend-react");
    expect(react.layers).not.toContain("qa");
    expect(react.omitted).toContain("qa");

    const withQa = resolveAnswers(
      { ...answers, frontend: "react", qa: "playwright" },
      decisions,
      standards,
    );
    expect(withQa.ok).toBe(true);
    if (!withQa.ok) return;
    expect(withQa.layers).toContain("frontend-react");
    expect(withQa.layers).toContain("qa");
  });

  it("rejects the QA preset without a React frontend", () => {
    const answers = resolveExample(decisions, "minimal-api-express-drizzle");
    const result = resolveAnswers(
      { ...answers, frontend: "api-only", qa: "playwright" },
      decisions,
      standards,
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe("CONSTRAINT_VIOLATED");
    expect(result.reason).toBe(
      "QA preset requires a React frontend; API-only has no apps/web.",
    );
  });
});
