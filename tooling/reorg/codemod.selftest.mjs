#!/usr/bin/env node
/**
 * Self-test for tooling/reorg/codemod.mjs (no vitest).
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const codemod = path.join(__dirname, "codemod.mjs");
const mapping = path.join(repoRoot, "planning/reorg/mapping.yaml");

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "codemod-selftest-"));
const sample = path.join(tmp, "sample.ts");
fs.writeFileSync(
  sample,
  `import x from "@eristack/comms/drizzle";
import y from "@eristack/comms";
import z from "@eristack/comms-foo";
`,
);

const out = execSync(
  `node "${codemod}" --mapping "${mapping}" --group messaging "${sample}"`,
  { encoding: "utf8" },
);

assert.match(out, /@eristack\/comms\/drizzle -> @eristack\/messaging\/comms\/drizzle/);
assert.match(out, /@eristack\/comms -> @eristack\/messaging\/comms/);
assert.doesNotMatch(out, /comms-foo/);

console.log("codemod.selftest: OK");