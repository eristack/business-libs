#!/usr/bin/env node
/**
 * Validate planning/reorg/mapping.yaml against the current package export maps.
 *   node tooling/checks/mapping.mjs          structural checks (CI)
 *   node tooling/checks/mapping.mjs --new    also verify each non-dropped `new` resolves to an
 *                                            exports entry of the new group package (not wired yet)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const packagesDir = path.join(repoRoot, "packages");
const mappingPath = path.join(repoRoot, "planning/reorg/mapping.yaml");
const checkNew = process.argv.includes("--new");

const STATUSES = new Set([
  "port",
  "unchanged",
  "usage-gated",
  "backseat-adapter",
  "dropped",
  "planner-assigned-A",
  "planner-assigned-B",
  "planner-assigned-PLANNER-SPLIT",
]);

function listPublishablePackages() {
  const found = [];
  for (const category of fs.readdirSync(packagesDir, { withFileTypes: true })) {
    if (!category.isDirectory()) continue;
    const categoryDir = path.join(packagesDir, category.name);
    for (const slug of fs.readdirSync(categoryDir, { withFileTypes: true })) {
      if (!slug.isDirectory()) continue;
      const pkgDir = path.join(categoryDir, slug.name);
      const pkgJsonPath = path.join(pkgDir, "package.json");
      if (!fs.existsSync(pkgJsonPath)) continue;
      const pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, "utf8"));
      if (pkgJson.private) continue;
      if (!String(pkgJson.name ?? "").startsWith("@eristack/")) continue;
      found.push({ name: pkgJson.name, pkgDir, pkgJson });
    }
  }
  return found;
}

function parseMapping(file) {
  const rows = [];
  let cur = null;
  for (const [i, line] of fs.readFileSync(file, "utf8").split("\n").entries()) {
    const m = line.match(/^\s*(- )?(old|new|status|tiga_used):\s*(.*?)\s*$/);
    if (!m) continue;
    if (m[2] === "old" && m[1]) {
      cur = { line: i + 1 };
      rows.push(cur);
    }
    if (!cur) continue;
    let v = m[3];
    if (v === "null") v = null;
    else if (/^".*"$/.test(v)) v = v.slice(1, -1);
    cur[m[2]] = v;
  }
  return rows;
}

function specifier(name, key) {
  return key === "." ? name : `${name}${key.slice(1)}`;
}

const errors = [];
const packages = listPublishablePackages();
const byName = new Map(packages.map((p) => [p.name, p]));
const rows = parseMapping(mappingPath);

const current = new Set();
for (const pkg of packages) {
  for (const key of Object.keys(pkg.pkgJson.exports ?? {})) current.add(specifier(pkg.name, key));
}

const seenOld = new Map();
const seenNew = new Map();
for (const r of rows) {
  const where = `mapping.yaml:${r.line}`;
  if (!r.old) {
    errors.push(`${where}: row without old`);
    continue;
  }
  // (3) duplicates
  if (seenOld.has(r.old)) errors.push(`${where}: duplicate old ${r.old} (first at line ${seenOld.get(r.old)})`);
  else seenOld.set(r.old, r.line);
  // (1) exists today
  if (!current.has(r.old)) errors.push(`${where}: old ${r.old} is not a current export`);
  // (4) status
  if (!STATUSES.has(r.status)) errors.push(`${where}: ${r.old} has invalid status ${JSON.stringify(r.status)}`);
  // (5) new non-null unless dropped
  if (r.status !== "dropped" && !r.new) errors.push(`${where}: ${r.old} has null new but status ${r.status}`);
  // (6) unique new
  if (r.new) {
    if (seenNew.has(r.new)) errors.push(`${where}: new ${r.new} also used at line ${seenNew.get(r.new)}`);
    else seenNew.set(r.new, r.line);
  }
}
// (2) every current export is mapped
for (const spec of [...current].sort()) {
  if (!seenOld.has(spec)) errors.push(`current export ${spec} has no mapping row`);
}

if (checkNew) {
  for (const r of rows) {
    if (!r.new || r.status === "dropped" || r.status === "planner-assigned-PLANNER-SPLIT") continue;
    const parts = r.new.split("/");
    const name = parts.slice(0, 2).join("/");
    const key = parts.length > 2 ? `./${parts.slice(2).join("/")}` : ".";
    const pkg = byName.get(name);
    if (!pkg) {
      errors.push(`mapping.yaml:${r.line}: new ${r.new} — package ${name} does not exist yet`);
    } else if (!(key in (pkg.pkgJson.exports ?? {}))) {
      errors.push(`mapping.yaml:${r.line}: new ${r.new} — ${name} has no exports["${key}"]`);
    }
  }
}

if (errors.length) {
  console.error("mapping: FAILED\n");
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(`mapping: OK — ${rows.length} rows, ${current.size} current exports across ${packages.length} packages`);
