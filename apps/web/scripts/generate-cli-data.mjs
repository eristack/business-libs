#!/usr/bin/env node
/**
 * Generate apps/web/src/generated/cli.json from CLI decisions + standards.
 * Usage: node scripts/generate-cli-data.mjs [--check]
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { parse: parseYaml } = require("yaml");

const webRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(webRoot, "../..");
const decisionsPath = path.join(
  repoRoot,
  "packages/infrastructure/cli/standards/decisions.yaml",
);
const standardsPath = path.join(
  repoRoot,
  "packages/infrastructure/cli/standards/erp-standards.yaml",
);
const outPath = path.join(webRoot, "src/generated/cli.json");
const check = process.argv.includes("--check");

const LAYER_ORDER = [
  "base",
  "http-express",
  "http-nest",
  "orm-drizzle",
  "orm-prisma",
  "orm-drizzle-sibling",
  "orm-prisma-sibling",
  "tenancy",
  "gateway-vercel",
  "frontend-react",
  "buildorder-backseat-first",
  "module-documents",
  "module-accounting",
  "module-inventory",
  "module-payments",
  "module-messaging",
  "module-files",
  "oauth-client",
  "oauth-provider",
  "magic-link",
  "api-keys",
  "abac",
  "deploy-vercel",
  "deploy-node",
];

/** @param {unknown} value */
function asString(value) {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
}

/** @param {unknown} option */
function normalizeOption(option) {
  if (!option || typeof option !== "object") {
    throw new Error("option must be an object");
  }
  const row = /** @type {Record<string, unknown>} */ (option);
  return {
    value: asString(row.value),
    offered: row.offered === true,
    label: asString(row.label),
    effect: asString(row.effect),
  };
}

/** @param {unknown} rule */
function normalizeRequires(rule) {
  if (!rule || typeof rule !== "object") return null;
  const row = /** @type {Record<string, unknown>} */ (rule);
  /** @type {Record<string, unknown>} */
  const out = {
    when: row.when && typeof row.when === "object" ? row.when : {},
    reason: asString(row.reason),
  };
  if (row.need && typeof row.need === "object") out.need = row.need;
  if (typeof row.needFollowUp === "string") out.needFollowUp = row.needFollowUp;
  return out;
}

/** @param {unknown} rule */
function normalizeConflicts(rule) {
  if (!rule || typeof rule !== "object") return null;
  const row = /** @type {Record<string, unknown>} */ (rule);
  return {
    when: row.when && typeof row.when === "object" ? row.when : {},
    reason: asString(row.reason),
  };
}

/** @param {unknown} followUp */
function normalizeFollowUp(followUp) {
  if (!followUp || typeof followUp !== "object") {
    throw new Error("followUp must be an object");
  }
  const row = /** @type {Record<string, unknown>} */ (followUp);
  return {
    id: asString(row.id),
    parent: typeof row.parent === "string" ? row.parent : undefined,
    when: row.when && typeof row.when === "object" ? row.when : undefined,
    question: asString(row.question),
    multi: row.multi === true,
    options: Array.isArray(row.options) ? row.options.map(normalizeOption) : [],
    default: row.default ?? null,
    requires: Array.isArray(row.requires)
      ? row.requires.map(normalizeRequires).filter(Boolean)
      : [],
    conflicts: Array.isArray(row.conflicts)
      ? row.conflicts.map(normalizeConflicts).filter(Boolean)
      : [],
  };
}

/** @param {unknown} question */
function normalizeQuestion(question) {
  if (!question || typeof question !== "object") {
    throw new Error("question must be an object");
  }
  const row = /** @type {Record<string, unknown>} */ (question);
  /** @type {Record<string, unknown>} */
  const out = {
    id: asString(row.id),
    question: asString(row.question),
    multi: row.multi === true,
    options: Array.isArray(row.options) ? row.options.map(normalizeOption) : [],
    default: row.default ?? null,
    requires: Array.isArray(row.requires)
      ? row.requires.map(normalizeRequires).filter(Boolean)
      : [],
    conflicts: Array.isArray(row.conflicts)
      ? row.conflicts.map(normalizeConflicts).filter(Boolean)
      : [],
  };
  if (Array.isArray(row.followUps)) {
    out.followUps = row.followUps.map(normalizeFollowUp);
  }
  if (Array.isArray(row.fields)) {
    out.fields = row.fields.map((field) => {
      const f = /** @type {Record<string, unknown>} */ (field ?? {});
      return {
        id: asString(f.id),
        kind: asString(f.kind),
        required: f.required === true,
        default: f.default ?? null,
        note: typeof f.note === "string" ? asString(f.note) : undefined,
      };
    });
  }
  return out;
}

function buildCliData() {
  const decisions = parseYaml(fs.readFileSync(decisionsPath, "utf8")) ?? {};
  const standardsDoc = parseYaml(fs.readFileSync(standardsPath, "utf8")) ?? {};

  const questions = Array.isArray(decisions.questions)
    ? decisions.questions.map(normalizeQuestion)
    : [];
  const followUps = Array.isArray(decisions.followUps)
    ? decisions.followUps.map(normalizeFollowUp)
    : [];
  const examples = Array.isArray(decisions.examples)
    ? decisions.examples.map((example) => {
        const row = /** @type {Record<string, unknown>} */ (example ?? {});
        return {
          id: asString(row.id),
          title: asString(row.title),
          answers: row.answers ?? {},
        };
      })
    : [];

  const standards = Array.isArray(standardsDoc.standards)
    ? standardsDoc.standards.map((entry) => {
        const row = /** @type {Record<string, unknown>} */ (entry ?? {});
        return {
          id: asString(row.id),
          title: asString(row.title),
          rule: asString(row.rule),
        };
      })
    : [];

  return {
    kind: asString(decisions.kind) || "erp",
    schemaVersion: asString(decisions.schemaVersion) || "1",
    notOfferedReason: "not offered in this CLI version",
    layerOrder: LAYER_ORDER,
    questions,
    followUps,
    examples,
    standards,
  };
}

function serialize(data) {
  return `${JSON.stringify(data, null, 2)}\n`;
}

function main() {
  if (!fs.existsSync(decisionsPath)) {
    console.error(`Missing ${path.relative(repoRoot, decisionsPath)}`);
    process.exit(1);
  }
  const data = buildCliData();
  const out = serialize(data);

  if (check) {
    if (!fs.existsSync(outPath)) {
      console.error("cli.json is missing — run: node scripts/generate-cli-data.mjs");
      process.exit(1);
    }
    const prev = fs.readFileSync(outPath, "utf8");
    if (prev !== out) {
      console.error("apps/web/src/generated/cli.json is stale — run: node scripts/generate-cli-data.mjs");
      process.exit(1);
    }
    console.log("OK — cli.json in sync");
    return;
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, out);
  console.log(`Wrote ${path.relative(repoRoot, outPath)}`);
}

main();
