import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const dbRoot = path.resolve(here, "..");
const schemaDir = path.join(dbRoot, "prisma", "schema");
const fragmentsDir = path.join(dbRoot, "prisma", "fragments");

const PACKAGE_FRAGMENTS = [
  "@eristack/access/jwt-auth/prisma/schema.prisma",
  "@eristack/access/rbac/prisma/schema.prisma",
  "@eristack/business/doc-number/prisma/schema.prisma",
  "@eristack/runtime/epoch/prisma/schema.prisma",
  "@eristack/runtime/idempotency/prisma/schema.prisma",
  "@eristack/runtime/outbox/prisma/schema.prisma",
];

function isPostgres() {
  const dialect = process.env.APP_DB_DIALECT?.trim();
  if (dialect === "pgsql" || dialect === "postgres" || dialect === "postgresql") {
    return true;
  }
  const url = process.env.DATABASE_URL?.trim() ?? "";
  return url.startsWith("postgres://") || url.startsWith("postgresql://");
}

function provider() {
  return isPostgres() ? "postgresql" : "sqlite";
}

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: dbRoot,
    encoding: "utf8",
    env: process.env,
    stdio: "inherit",
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function writeBaseSchema(prismaProvider) {
  mkdirSync(schemaDir, { recursive: true });
  writeFileSync(
    path.join(schemaDir, "base.prisma"),
    `generator client {
  provider = "prisma-client"
  output   = "../generated"
}

datasource db {
  provider = "${prismaProvider}"
}
`,
  );
}

function copyAppFragments(prismaProvider) {
  copyFileSync(
    path.join(fragmentsDir, `app.${prismaProvider}.prisma`),
    path.join(schemaDir, "app.prisma"),
  );
  copyFileSync(
    path.join(fragmentsDir, `document-lines.${prismaProvider}.prisma`),
    path.join(schemaDir, "document-lines.prisma"),
  );
  if (!existsSync(fragmentsDir)) return;
  for (const name of readdirSync(fragmentsDir).sort()) {
    const suffix = `.${prismaProvider}.prisma`;
    if (!name.endsWith(suffix)) continue;
    if (name.startsWith("app.") || name.startsWith("document-lines.")) continue;
    copyFileSync(
      path.join(fragmentsDir, name),
      path.join(schemaDir, name.replace(suffix, ".prisma")),
    );
  }
}

function snapshotSchema() {
  if (!existsSync(schemaDir)) return "";
  return readdirSync(schemaDir)
    .filter((name) => name.endsWith(".prisma"))
    .sort()
    .map((name) => `${name}\n${readFileSync(path.join(schemaDir, name), "utf8")}`)
    .join("\n");
}

function syncSchema() {
  const prismaProvider = provider();
  writeBaseSchema(prismaProvider);
  copyAppFragments(prismaProvider);
  run("pnpm", [
    "exec",
    "eristack-prisma",
    "schema",
    "sync",
    ...PACKAGE_FRAGMENTS,
    "--out",
    "prisma/schema",
    "--provider",
    prismaProvider,
    "--clean",
  ]);
}

const check = process.argv.includes("--check");
const syncOnly = process.argv.includes("--sync-only");

if (check) {
  const before = snapshotSchema();
  syncSchema();
  const after = snapshotSchema();
  if (before && before !== after) {
    process.stderr.write(
      "Prisma schema fragments drifted. Run pnpm --filter db prisma:prepare.\n",
    );
    process.exit(1);
  }
  process.exit(0);
}

syncSchema();
if (!syncOnly) {
  run("pnpm", ["exec", "prisma", "generate", "--config", "prisma.config.ts"]);
}

if (existsSync(path.join(dbRoot, "prisma", "generated", ".gitkeep"))) {
  rmSync(path.join(dbRoot, "prisma", "generated", ".gitkeep"), { force: true });
}
