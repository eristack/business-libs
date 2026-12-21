#!/usr/bin/env node
/**
 * Live Postgres parity (Drizzle tables vs Prisma fragments) for every package with an
 * eristack-schema config. Runs only when ERISTACK_PRISMA_TEST_PG_URL is set (CI sets it).
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const url = process.env.ERISTACK_PRISMA_TEST_PG_URL;
if (!url) {
  console.log("skipped — set ERISTACK_PRISMA_TEST_PG_URL to run");
  process.exit(0);
}
const groups = path.join(root, "packages/groups");
const cli = path.join(groups, "schema/dist/cli.js");
let failed = false;
for (const name of fs.readdirSync(groups)) {
  const dir = path.join(groups, name);
  if (!fs.existsSync(path.join(dir, "eristack-schema.config.ts"))) continue;
  try {
    execFileSync("node", [cli, "parity", "--url", url, "--cwd", dir], { stdio: "inherit" });
    console.log(`ok ${name}`);
  } catch {
    failed = true;
    console.error(`parity failed: ${name}`);
  }
}
process.exit(failed ? 1 : 0);
