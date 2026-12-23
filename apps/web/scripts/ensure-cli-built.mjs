#!/usr/bin/env node
// The /cli page runs @eristack/cli. turbo builds it first; a plain `pnpm build`
// in apps/web (Vercel) or `pnpm dev` on a fresh clone does not.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const cli = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../packages/infrastructure/cli",
);
const outputs = ["dist/index.js", "dist/index.d.ts", "dist/node/index.js"];

if (!outputs.every((file) => existsSync(path.join(cli, file)))) {
  console.log("Building @eristack/cli for the /cli page");
  const result = spawnSync("pnpm", ["build"], { cwd: cli, stdio: "inherit" });
  process.exit(result.status ?? 1);
}
