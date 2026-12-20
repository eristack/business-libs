#!/usr/bin/env node
/**
 * Sync apps/web/src/generated/site-data.json from repo facts.
 * Usage: node tooling/sync/web-data.mjs [--check]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";
import { listEristackPackages } from "../lib/packages.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const outPath = path.join(repoRoot, "apps/web/src/generated/site-data.json");
const backlogPath = path.join(repoRoot, "planning/backlog.yaml");
const mappingPath = path.join(repoRoot, "planning/reorg/mapping.yaml");
const changesetDir = path.join(repoRoot, ".changeset");
const check = process.argv.includes("--check");

const PACKAGE_CATEGORIES = new Set(["groups", "ai", "infrastructure", "registries"]);

const SKIP_DIR_NAMES = new Set(["node_modules", "dist"]);

/** @param {string} block */
function scalarFromFrontmatterLine(block, key) {
  const m = block.match(new RegExp(`^${key}:\\s*(?:"([^"]*)"|'([^']*)'|(.+))$`, "m"));
  if (!m) return "";
  return (m[1] ?? m[2] ?? m[3] ?? "").trim();
}

/** @param {string} raw */
function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match?.[1]) return {};
  const body = match[1];
  try {
    return parseYaml(body) ?? {};
  } catch {
    return {
      title: scalarFromFrontmatterLine(body, "title"),
      description: scalarFromFrontmatterLine(body, "description"),
    };
  }
}

/**
 * @param {string} docsDir
 * @param {string} relPrefix — path under docs/ for the current directory
 */
function discoverDocPages(docsDir, relPrefix = "") {
  /** @type {{ slug: string; title: string; description: string }[]} */
  const pages = [];
  if (!fs.existsSync(docsDir)) return pages;

  for (const entry of fs.readdirSync(docsDir, { withFileTypes: true })) {
    if (SKIP_DIR_NAMES.has(entry.name)) continue;

    const full = path.join(docsDir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name.startsWith("_")) continue;
      const childPrefix = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
      pages.push(...discoverDocPages(full, childPrefix));
      continue;
    }

    if (!entry.name.endsWith(".md") || entry.name.startsWith("_")) continue;

    const base = entry.name.slice(0, -3);
    const slug =
      base === "index"
        ? relPrefix || "index"
        : relPrefix
          ? `${relPrefix}/${base}`
          : base;

    const fm = parseFrontmatter(fs.readFileSync(full, "utf8"));
    const title = typeof fm.title === "string" ? fm.title.trim() : "";
    const description =
      typeof fm.description === "string" ? fm.description.replace(/\s+/g, " ").trim() : "";

    pages.push({ slug, title, description });
  }

  return pages.sort((a, b) => a.slug.localeCompare(b.slug));
}

/** @param {string} pkgDir */
function listSkillDirNames(pkgDir) {
  const skillsDir = path.join(pkgDir, "skills");
  if (!fs.existsSync(skillsDir)) return [];
  return fs
    .readdirSync(skillsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !SKIP_DIR_NAMES.has(e.name))
    .map((e) => e.name)
    .filter((name) => fs.existsSync(path.join(skillsDir, name, "SKILL.md")))
    .sort();
}

/** @param {Record<string, unknown>} pkgJson */
function subpathsFromExports(pkgJson) {
  const exports = pkgJson.exports;
  if (!exports || typeof exports !== "object" || Array.isArray(exports)) {
    return ["."];
  }
  return Object.keys(exports)
    .sort((a, b) => a.localeCompare(b))
    .map((key) => (key === "." ? "." : key));
}

function loadMapping() {
  const doc = parseYaml(fs.readFileSync(mappingPath, "utf8")) ?? {};
  const entries = Array.isArray(doc.entries) ? doc.entries : [];
  return entries
    .filter((e) => e && (e.new != null || e.status === "dropped"))
    .map((e) => ({
      old: String(e.old ?? ""),
      new: e.new == null ? null : String(e.new),
      status: String(e.status ?? ""),
    }))
    .sort((a, b) => a.old.localeCompare(b.old));
}

function countChangesets() {
  if (!fs.existsSync(changesetDir)) return 0;
  return fs
    .readdirSync(changesetDir)
    .filter((f) => f.endsWith(".md") && f !== "README.md").length;
}

function buildSiteData() {
  const rawPackages = listEristackPackages(repoRoot).filter((p) =>
    PACKAGE_CATEGORIES.has(p.category),
  );

  const packages = [];

  for (const p of rawPackages) {
    const pkgJsonPath = path.join(p.dir, "package.json");
    const pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, "utf8"));
    if (pkgJson.private === true) continue;

    const docPages = discoverDocPages(path.join(p.dir, "docs"));
    const skills = listSkillDirNames(p.dir);
    const subpaths = subpathsFromExports(pkgJson);

    /** @type {Record<string, unknown>} */
    const entry = {
      name: p.name,
      slug: p.slug,
      category: p.category,
      directory: p.relDir,
      version: p.version ?? String(pkgJson.version ?? ""),
      description: p.description ?? String(pkgJson.description ?? ""),
      subpaths,
      docPages,
      skills,
      hasTicket: p.hasTicket,
    };

    if (typeof pkgJson.homepage === "string" && pkgJson.homepage.trim()) {
      entry.homepage = pkgJson.homepage.trim();
    }

    packages.push(entry);
  }

  packages.sort((a, b) => a.name.localeCompare(b.name));

  const mapping = loadMapping();
  const backlog = parseYaml(fs.readFileSync(backlogPath, "utf8")) ?? {};
  const roadmap = (backlog.items ?? [])
    .filter((i) => i.status === "open")
    .map((i) => ({ id: String(i.id), title: String(i.title), kind: String(i.kind), priority: Number(i.priority), ...(i.package ? { package: String(i.package) } : {}) }))
    .sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id));

  let subpathCount = 0;
  let docPageCount = 0;
  let skillCount = 0;
  for (const pkg of packages) {
    subpathCount += pkg.subpaths.length;
    docPageCount += pkg.docPages.length;
    skillCount += pkg.skills.length;
  }

  const stats = {
    packages: packages.length,
    subpaths: subpathCount,
    docPages: docPageCount,
    skills: skillCount,
    mappedSpecifiers: mapping.length,
    changesets: countChangesets(),
  };

  return {
    packages,
    stats,
    mapping,
    roadmap,
    tenets: [],
  };
}

function serialize(data) {
  return `${JSON.stringify(data, null, 2)}\n`;
}

function main() {
  const data = buildSiteData();
  const out = serialize(data);

  if (check) {
    if (!fs.existsSync(outPath)) {
      console.error("site-data.json is missing — run: node tooling/sync/web-data.mjs");
      process.exit(1);
    }
    const prev = fs.readFileSync(outPath, "utf8");
    if (prev !== out) {
      console.error("apps/web/src/generated/site-data.json is stale — run: node tooling/sync/web-data.mjs");
      process.exit(1);
    }
    console.log("OK — site-data.json in sync");
    console.log(JSON.stringify(data.stats));
    return;
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, out);
  console.log(`Wrote ${path.relative(repoRoot, outPath)}`);
  console.log(JSON.stringify(data.stats));
}

main();