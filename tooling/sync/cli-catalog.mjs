#!/usr/bin/env node
/**
 * Keep packages/infrastructure/cli/catalog.json pinned to the versions in this workspace.
 * Generated apps install @eristack packages from this file, and the CLI test requires the pins
 * to match package.json. Run by `pnpm sync`, so the Version PR (`pnpm version-packages`)
 * updates the pins in the same commit that bumps the versions.
 *   node tooling/sync/cli-catalog.mjs          write
 *   node tooling/sync/cli-catalog.mjs --check  fail on drift
 */
import fs from "node:fs";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "../..");
const catalogPath = path.join(repoRoot, "packages/infrastructure/cli/catalog.json");
const check = process.argv.includes("--check");

const versions = new Map();
const packagesDir = path.join(repoRoot, "packages");
for (const group of fs.readdirSync(packagesDir)) {
  const groupDir = path.join(packagesDir, group);
  if (!fs.statSync(groupDir).isDirectory()) continue;
  for (const slug of fs.readdirSync(groupDir)) {
    const file = path.join(groupDir, slug, "package.json");
    if (!fs.existsSync(file)) continue;
    const pkg = JSON.parse(fs.readFileSync(file, "utf8"));
    if (pkg.name && pkg.version) versions.set(pkg.name, pkg.version);
  }
}

const raw = fs.readFileSync(catalogPath, "utf8");
const catalog = JSON.parse(raw);
const drift = [];
for (const name of Object.keys(catalog.eristack)) {
  const version = versions.get(name);
  if (!version) {
    console.error(`cli-catalog: ${name} is pinned but is not a workspace package`);
    process.exit(1);
  }
  const want = `^${version}`;
  if (catalog.eristack[name] !== want) {
    drift.push(`${name}: ${catalog.eristack[name]} -> ${want}`);
    catalog.eristack[name] = want;
  }
}

if (drift.length === 0) {
  console.log("cli-catalog: OK");
} else if (check) {
  console.error(`cli-catalog: stale pins\n  ${drift.join("\n  ")}`);
  process.exit(1);
} else {
  fs.writeFileSync(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`);
  console.log(`cli-catalog: updated\n  ${drift.join("\n  ")}`);
}
