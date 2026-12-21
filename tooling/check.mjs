#!/usr/bin/env node
/**
 * The one gate. CI runs exactly this; green locally means green in CI.
 *   pnpm check          repo checks → turbo build/typecheck/test on packages affected vs origin/main → post-build checks
 *   pnpm check:all      same, every package (main pushes, release prep)
 *   pnpm check --repo   repo checks only (seconds; no build)
 */
import { execSync } from "node:child_process";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "..");
const args = process.argv.slice(2);
const all = args.includes("--all");
const repoOnly = args.includes("--repo");

const REPO_CHECKS = [
  ["generated files in sync", "node tooling/sync.mjs --check"],
  ["changesets policy", "node tooling/checks/changesets.mjs"],
  ["publish dependency hygiene", "node tooling/checks/publish-deps.mjs"],
  ["cross-cutting skill sources", "node tooling/checks/skill-sources.mjs --ci"],
  ["no createMemory on root exports", "node tooling/checks/memory-exports.mjs --ci"],
  ["recipe trigger overlap", "node tooling/checks/recipe-overlap.mjs"],
  ["planning backlog", "node tooling/checks/planning.mjs"],
  ["peer lint", "node tooling/checks/peers.mjs"],
  ["mapping table", "node tooling/checks/mapping.mjs"],
];

const TURBO = `pnpm exec turbo run build typecheck test --output-logs=errors-only${all ? "" : " --affected"}`;

const POST_BUILD = [
  ["build every package (cache hits)", "pnpm exec turbo run build --output-logs=errors-only --filter=./packages/*/*"],
  // Type-checks skill code blocks against each package's built types, so it needs `dist`.
  ["intent skills", "node tooling/checks/skills.mjs"],
  ["export maps resolve to dist", "node tooling/checks/exports.mjs"],
  ["schema generated files match definitions", "node packages/groups/schema/dist/cli.js check --workspace --root ."],
  ["schema postgres parity (when ERISTACK_PRISMA_TEST_PG_URL is set)", "node tooling/checks/schema-parity.mjs"],
  ["size budget", "node tooling/checks/size.mjs"],
  ["ticket.yaml subscriptions", "node packages/ai/ai-ticket-generator/dist/cli.js check"],
  ["drizzle integration suites covered", "node tooling/integration-tests.mjs --verify-covered"],
];

const steps = repoOnly
  ? REPO_CHECKS
  : [...REPO_CHECKS, [all ? "turbo build typecheck test (all)" : "turbo build typecheck test (affected)", TURBO], ...POST_BUILD];

const env = { ...process.env, TURBO_SCM_BASE: process.env.TURBO_SCM_BASE ?? "origin/main" };
const timings = [];

for (const [label, cmd] of steps) {
  console.log(`\n▸ ${label}\n  $ ${cmd}`);
  const started = Date.now();
  try {
    execSync(cmd, { cwd: repoRoot, stdio: "inherit", env });
  } catch {
    console.error(`\n✗ ${label} failed — rerun: ${cmd}`);
    process.exit(1);
  }
  timings.push(`  ✓ ${label} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
}

console.log(`\n${timings.join("\n")}\n\n✓ check passed`);
