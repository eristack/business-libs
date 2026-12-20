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
const groupArgIdx = process.argv.indexOf("--group");
const groupFilter = groupArgIdx >= 0 ? process.argv[groupArgIdx + 1] : null;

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

function collectExportArtifactPaths(exportsField) {
  const paths = new Set();
  if (!exportsField || typeof exportsField !== "object") return paths;
  for (const value of Object.values(exportsField)) {
    if (typeof value === "string") {
      paths.add(value);
      continue;
    }
    if (value.import?.default) paths.add(value.import.default);
    if (value.import?.types) paths.add(value.import.types);
    if (value.require?.default) paths.add(value.require.default);
    if (value.require?.types) paths.add(value.require.types);
    if (value.types) paths.add(value.types);
  }
  return paths;
}

const errors = [];
const packages = listPublishablePackages();
const byName = new Map(packages.map((p) => [p.name, p]));
const rows = parseMapping(mappingPath);

const current = new Set();
for (const pkg of packages) {
  for (const key of Object.keys(pkg.pkgJson.exports ?? {})) current.add(specifier(pkg.name, key));
}

const newSpecs = new Set(rows.filter((r) => r.new).map((r) => r.new));

/** @param {string} old */
function memberRootFromOld(old) {
  const parts = old.split("/");
  if (parts.length < 2) return null;
  return `${parts[0]}/${parts[1]}`;
}

/** @param {string} memberRoot e.g. @eristack/file-manager */
function groupPrefixForMemberRoot(memberRoot) {
  const row = rows.find((r) => r.status === "port" && r.old === memberRoot);
  if (!row?.new) return null;
  const p = row.new.split("/");
  return `${p[0]}/${p[1]}`;
}

/** Temporary group export while backseat modules stay on Pending 4b. */
function temporaryBackseatExport(row) {
  if (row.status !== "backseat-adapter") return null;
  const memberRoot = memberRootFromOld(row.old);
  if (!memberRoot) return null;
  const groupPrefix = groupPrefixForMemberRoot(memberRoot);
  if (!groupPrefix) return null;
  return `${groupPrefix}/${row.old.slice("@eristack/".length)}`;
}

const temporaryBackseatExports = new Set(
  rows.map((r) => temporaryBackseatExport(r)).filter(Boolean),
);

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
  // (1) exists today, or port row whose new export is already live (group migrated in-repo)
  if (!current.has(r.old)) {
    const migrated = r.status === "port" && r.new && current.has(r.new);
    const dropped = r.status === "dropped";
    const backseatTemp =
      r.status === "backseat-adapter" &&
      temporaryBackseatExport(r) &&
      current.has(temporaryBackseatExport(r));
    const backseatModulePorted =
      r.status === "port" &&
      r.new?.startsWith("@eristack/backseat/modules/") &&
      current.has(r.new);
    if (!migrated && !dropped && !backseatTemp && !backseatModulePorted) {
      errors.push(`${where}: old ${r.old} is not a current export`);
    }
  }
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
// (2) every current export is mapped (as old or as a port target)
for (const spec of [...current].sort()) {
  if (temporaryBackseatExports.has(spec)) continue;
  if (!seenOld.has(spec) && !newSpecs.has(spec)) {
    errors.push(`current export ${spec} has no mapping row`);
  }
}

if (checkNew) {
  const groupPrefix = groupFilter ? `@eristack/${groupFilter}` : null;
  for (const r of rows) {
    if (!r.new || r.status === "dropped" || r.status === "planner-assigned-PLANNER-SPLIT") continue;
    if (groupPrefix && !r.new.startsWith(`${groupPrefix}/`) && r.new !== groupPrefix) continue;
    if (groupFilter === "backseat") {
      if (!r.new.startsWith("@eristack/backseat/modules/") || r.status !== "port") continue;
    }
    const parts = r.new.split("/");
    const name = parts.slice(0, 2).join("/");
    const key = parts.length > 2 ? `./${parts.slice(2).join("/")}` : ".";
    const pkg = byName.get(name);
    if (!pkg) {
      errors.push(`mapping.yaml:${r.line}: new ${r.new} — package ${name} does not exist yet`);
      continue;
    }
    if (!(key in (pkg.pkgJson.exports ?? {}))) {
      errors.push(`mapping.yaml:${r.line}: new ${r.new} — ${name} has no exports["${key}"]`);
      continue;
    }
    if (groupFilter) {
      const exportEntry = pkg.pkgJson.exports[key];
      for (const rel of collectExportArtifactPaths({ [key]: exportEntry })) {
        const abs = path.join(pkg.pkgDir, rel);
        if (!fs.existsSync(abs)) {
          errors.push(`mapping.yaml:${r.line}: new ${r.new} — missing built file ${rel}`);
        }
      }
    }
  }
}

if (errors.length) {
  console.error("mapping: FAILED\n");
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(`mapping: OK — ${rows.length} rows, ${current.size} current exports across ${packages.length} packages`);
