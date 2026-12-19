#!/usr/bin/env node
/**
 * Size budget, Option A (planning/reorg D16). Run after `pnpm build`.
 * Per `exports` entry ESM (`import` condition) file: warn > 12 KB (exit 0), fail > 32 KB (exit 1).
 * Packages without dist/ are skipped with a note.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Waived entries (package -> export keys). Review in planning/reorg/stage-1/out-S2.md. */
const WAIVERS = {
  "@eristack/ai-knowledge": ["."],
  // qups line calculator: ~41 KB of pure logic (imports already external); splitting would change the public entry.
  "@eristack/business": ["./qups"],
};

const WARN_KB = 12;
const FAIL_KB = 32;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const packagesDir = path.join(repoRoot, "packages");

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
  return found.sort((a, b) => a.name.localeCompare(b.name));
}

function esmPath(value) {
  if (!value || typeof value === "string") return null;
  const imp = value.import;
  if (typeof imp === "string") return imp;
  if (imp && typeof imp === "object" && typeof imp.default === "string") return imp.default;
  return null;
}

const warnings = [];
const failures = [];
const waived = [];
const skipped = [];
let measured = 0;

for (const pkg of listPublishablePackages()) {
  if (!fs.existsSync(path.join(pkg.pkgDir, "dist"))) {
    skipped.push(pkg.name);
    continue;
  }
  for (const [key, value] of Object.entries(pkg.pkgJson.exports ?? {})) {
    const rel = esmPath(value);
    if (!rel) continue;
    const abs = path.join(pkg.pkgDir, rel);
    if (!fs.existsSync(abs)) continue; // exports.mjs reports missing artifacts
    const kb = fs.statSync(abs).size / 1024;
    measured++;
    const label = `${pkg.name} ${key} (${rel}) ${kb.toFixed(1)} KB`;
    const isWaived = WAIVERS[pkg.name]?.includes(key);
    if (kb > FAIL_KB) {
      if (isWaived) waived.push(label);
      else failures.push(`${label} > ${FAIL_KB} KB — split the entry or add a reviewed waiver in tooling/checks/size.mjs`);
    } else if (kb > WARN_KB) {
      warnings.push(label);
    }
  }
}

if (skipped.length) console.log(`size: skipped ${skipped.length} package(s) without dist/: ${skipped.join(", ")}`);
for (const w of warnings) console.log(`  warn (> ${WARN_KB} KB): ${w}`);
for (const w of waived) console.log(`  waived (> ${FAIL_KB} KB): ${w}`);

if (failures.length) {
  console.error("size: FAILED\n");
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log(`size: OK — ${measured} ESM entries measured, ${warnings.length} warning(s), ${waived.length} waived`);
