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

const allDir = path.join(tmp, "all-mode");
fs.mkdirSync(allDir, { recursive: true });
const miniMap = path.join(allDir, "mapping.yaml");
fs.writeFileSync(
  miniMap,
  `entries:
  - old: "@eristack/money"
    new: "@eristack/primitives/money"
    status: port
  - old: "@eristack/money/drizzle"
    new: "@eristack/primitives/money/drizzle"
    status: port
  - old: "@eristack/doc-number"
    new: "@eristack/business/doc-number"
    status: port
  - old: "@eristack/unknown-pkg"
    new: "@eristack/unknown-pkg"
    status: unchanged
  - old: "@eristack/backseat"
    new: "@eristack/backseat"
    status: unchanged
`,
);

const prefixSafe = path.join(allDir, "prefix.ts");
fs.writeFileSync(
  prefixSafe,
  `import a from "@eristack/money";
import b from "@eristack/money/drizzle";
`,
);

execSync(`node "${codemod}" --mapping "${miniMap}" --write --all "${prefixSafe}"`, {
  encoding: "utf8",
});
const prefixOut = fs.readFileSync(prefixSafe, "utf8");
assert.match(prefixOut, /@eristack\/primitives\/money\/drizzle/);
assert.match(prefixOut, /@eristack\/primitives\/money";/);
assert.doesNotMatch(prefixOut, /@eristack\/primitives\/money\/drizzle.*primitives\/money[^/]/);

const installSh = path.join(allDir, "install.md");
fs.writeFileSync(
  installSh,
  "pnpm add @eristack/doc-number @eristack/doc-number/drizzle\n",
);
execSync(`node "${codemod}" --mapping "${miniMap}" --write --all "${installSh}"`, {
  encoding: "utf8",
});
const installOut = fs.readFileSync(installSh, "utf8");
assert.equal(installOut.trim(), "pnpm add @eristack/business");
assert.equal((installOut.match(/@eristack\/business/g) || []).length, 1);

const pkgJson = path.join(allDir, "package.json");
fs.writeFileSync(
  pkgJson,
  `{
  "dependencies": {
    "@eristack/doc-number": "^0.2.0",
    "@eristack/money": "^0.1.9"
  }
}
`,
);
execSync(`node "${codemod}" --mapping "${miniMap}" --write --all "${pkgJson}"`, {
  encoding: "utf8",
});
const pkg = JSON.parse(fs.readFileSync(pkgJson, "utf8"));
assert.deepEqual(Object.keys(pkg.dependencies).sort(), [
  "@eristack/business",
  "@eristack/primitives",
]);
assert.equal(pkg.dependencies["@eristack/business"], "^0.2.0");

const backseatDir = path.join(allDir, "backseat");
fs.mkdirSync(backseatDir);
const mixed = path.join(backseatDir, "mixed.ts");
fs.writeFileSync(
  mixed,
  `import { createBackseat, type BackseatStore } from "@eristack/backseat";
`,
);
const typeOnly = path.join(backseatDir, "type-only.ts");
fs.writeFileSync(
  typeOnly,
  `import type { BackseatStore, JsonErrorBody } from "@eristack/backseat";
`,
);
const aliased = path.join(backseatDir, "aliased.ts");
fs.writeFileSync(
  aliased,
  `import { jsonError as je, HttpMethod } from "@eristack/backseat";
`,
);
const multiline = path.join(backseatDir, "multiline.ts");
fs.writeFileSync(
  multiline,
  `import {
  applyCollectionFilter,
  createBackseat,
} from "@eristack/backseat";
`,
);
execSync(`node "${codemod}" --mapping "${miniMap}" --write --all "${backseatDir}"`, {
  encoding: "utf8",
});

const mixedOut = fs.readFileSync(mixed, "utf8");
assert.match(mixedOut, /from "@eristack\/runtime\/store"/);
assert.match(mixedOut, /from "@eristack\/backseat"/);
assert.match(mixedOut, /BackseatStore/);
assert.match(mixedOut, /createBackseat/);

const typeOnlyOut = fs.readFileSync(typeOnly, "utf8");
assert.match(typeOnlyOut, /import type \{.*\} from "@eristack\/runtime\/store"/s);
assert.doesNotMatch(typeOnlyOut, /@eristack\/backseat/);

const aliasedOut = fs.readFileSync(aliased, "utf8");
assert.match(aliasedOut, /jsonError as je/);
assert.match(aliasedOut, /HttpMethod.*@eristack\/backseat/);

const multilineOut = fs.readFileSync(multiline, "utf8");
assert.match(multilineOut, /applyCollectionFilter[\s\S]*@eristack\/runtime\/store/);
assert.match(multilineOut, /createBackseat[\s\S]*@eristack\/backseat/);

const unmappedFile = path.join(allDir, "unmapped.ts");
fs.writeFileSync(
  unmappedFile,
  `import x from "@eristack/not-in-mapping";
import y from "@eristack/money/dist/chunk-abc.js";
`,
);
const unmappedErr = execSync(
  `node "${codemod}" --mapping "${miniMap}" --all "${unmappedFile}" 2>&1`,
  { encoding: "utf8" },
);
assert.match(unmappedErr, /unmapped @eristack/);
assert.match(unmappedErr, /@eristack\/not-in-mapping/);
assert.match(unmappedErr, /deep imports/);
assert.match(unmappedErr, /@eristack\/money\/dist\/chunk-abc.js/);

console.log("codemod.selftest: OK");