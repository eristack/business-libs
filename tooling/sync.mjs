#!/usr/bin/env node
/**
 * Regenerate every committed artifact derived from sources (docs nav, README package table, ai-knowledge catalog, AGENTS.md skill map).
 *   pnpm sync           write
 *   pnpm sync --check   fail on drift (CI)
 */
import { execSync } from "node:child_process";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "..");
const check = process.argv.includes("--check");

const steps = check
  ? [
      ["docs nav", "node tooling/checks/docs.mjs"],
      ["README package table", "node tooling/sync/readme-packages.mjs --check"],
      ["ai-knowledge catalog", "pnpm --filter @eristack/ai-knowledge run sync:check"],
      ["AGENTS.md skill map", "node tooling/sync/agents-map.mjs --check && node tooling/checks/agents-intent.mjs --ci"],
      ["web site data", "node tooling/sync/web-data.mjs --check"],
      ["CLI catalog pins", "node tooling/sync/cli-catalog.mjs --check"],
    ]
  : [
      ["docs nav", "node tooling/sync/docs.mjs"],
      ["README package table", "node tooling/sync/readme-packages.mjs"],
      ["ai-knowledge catalog", "pnpm --filter @eristack/ai-knowledge run sync"],
      ["AGENTS.md skill map", "pnpm exec intent install --map && node tooling/sync/agents-map.mjs"],
      ["web site data", "node tooling/sync/web-data.mjs"],
      ["CLI catalog pins", "node tooling/sync/cli-catalog.mjs"],
    ];

for (const [label, cmd] of steps) {
  console.log(`\n▸ ${label}`);
  try {
    execSync(cmd, { cwd: repoRoot, stdio: "inherit" });
  } catch {
    console.error(`\n✗ ${label} — ${check ? "generated files are stale: run `pnpm sync` and commit the result" : "sync failed"}`);
    process.exit(1);
  }
}
console.log(`\n✓ sync${check ? " --check" : ""} complete`);
