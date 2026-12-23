#!/usr/bin/env node
// Builds the app on the Screens tab of /cli: what the CLI writes, with two changes of ours.
// The address stays inside the frame, and search engines skip it.
// Run `node scripts/build-cli-demo.mjs` after a change to the web templates, and commit public/cli-demo.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DEMO, demoHash } from "./cli-demo-source.mjs";

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repo = path.resolve(web, "../..");
const out = path.join(web, "public/cli-demo");
fs.mkdirSync(path.join(repo, ".tmp-smoke"), { recursive: true });
const temp = fs.mkdtempSync(path.join(repo, ".tmp-smoke/cli-demo-"));
const app = path.join(temp, "acme-erp");

const run = (command, args, cwd) => {
  const result = spawnSync(command, args, { cwd, encoding: "utf8" });
  if (result.status !== 0) throw new Error(`${command} ${args.join(" ")}\n${result.stdout}\n${result.stderr}`);
};
/** Change one line, and stop when the template no longer has it. */
const patch = (file, from, to) => {
  const target = path.join(app, file);
  const text = fs.readFileSync(target, "utf8");
  if (!text.includes(from)) throw new Error(`${file} has no "${from}"`);
  fs.writeFileSync(target, text.replace(from, to));
};
const read = (dir, base = dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).reduce((files, entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return Object.assign(files, read(full, base));
    files[path.relative(base, full)] = fs.readFileSync(full, "utf8");
    return files;
  }, {});

try {
  fs.writeFileSync(
    path.join(temp, "answers.json"),
    JSON.stringify({ archetype: "custom", frontend: "react", modules: ["documents"], project: { name: "acme-erp" }, ...DEMO }),
  );
  const cli = path.join(repo, "packages/infrastructure/cli/dist/cli.js");
  run(process.execPath, [cli, "init", app, "--answers", path.join(temp, "answers.json"), "--yes", "--no-install", "--no-git", "--link-workspace", repo], temp);
  const hash = demoHash(read(app));

  patch("apps/web/src/router.tsx", "createRouter({ routeTree })", 'createRouter({ history: createMemoryHistory({ initialEntries: ["/"] }), routeTree })');
  patch("apps/web/src/router.tsx", "  createRootRoute,", "  createMemoryHistory,\n  createRootRoute,");
  patch("apps/web/index.html", "<title>", '<meta name="robots" content="noindex" />\n    <title>');
  run("pnpm", ["install", "--no-frozen-lockfile", "--prefer-offline"], app);
  run("pnpm", ["exec", "vite", "build", "--base", "/cli-demo/", "--outDir", out, "--emptyOutDir"], path.join(app, "apps/web"));
  fs.writeFileSync(path.join(out, "source.json"), `${JSON.stringify({ hash }, null, 2)}\n`);
  console.log(`cli demo: ${Object.keys(read(out)).length} files in public/cli-demo`);
} finally {
  fs.rmSync(temp, { force: true, recursive: true });
}
