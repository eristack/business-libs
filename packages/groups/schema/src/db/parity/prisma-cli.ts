import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PACKAGE_ROOT = path.resolve(HERE, "../../..");
const REPO_ROOT = path.resolve(PACKAGE_ROOT, "../../..");

/** `node_modules/.bin/prisma` in `from` or any parent (works for npm, pnpm and yarn layouts). */
function prismaBinAbove(from: string): string[] {
  const found: string[] = [];
  for (let dir = path.resolve(from); ; dir = path.dirname(dir)) {
    found.push(path.join(dir, "node_modules", ".bin", "prisma"));
    if (dir === path.dirname(dir)) return found;
  }
}

export function locatePrismaCli(explicit?: string, from: string = process.cwd()): string {
  if (explicit && existsSync(explicit)) return explicit;
  const candidates = [
    ...prismaBinAbove(from),
    path.join(PACKAGE_ROOT, "node_modules", ".bin", "prisma"),
    path.join(REPO_ROOT, "node_modules", ".bin", "prisma"),
    path.join(REPO_ROOT, "packages/groups/prisma/node_modules/.bin/prisma"),
    path.join(REPO_ROOT, "tooling/test-harness/node_modules/.bin/prisma"),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  throw new Error(
    "prisma CLI not found — add prisma as a devDependency or set prismaCli in comparePostgresSchemas",
  );
}

export function runPrisma(
  args: string[],
  cwd: string,
  prismaCli?: string,
  from?: string,
): string {
  const prisma = locatePrismaCli(prismaCli, from);
  const result = spawnSync(prisma, args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, TZ: "UTC" },
  });
  if (result.status !== 0) {
    throw new Error(
      `prisma ${args.join(" ")} failed (${result.status}): ${result.stderr || result.stdout}`,
    );
  }
  return result.stdout;
}

export function prismaMigrateDiffScript(
  fragment: string,
  provider: "postgresql" | "sqlite",
  datasourceUrl: string,
  prismaCli?: string,
  packageRoot: string = process.cwd(),
): string {
  // Inside the caller's package, so the temp config can resolve `prisma/config`.
  const cacheDir = path.join(packageRoot, "node_modules", ".cache", "eristack-schema");
  mkdirSync(cacheDir, { recursive: true });
  const dir = mkdtempSync(path.join(cacheDir, "prisma-diff-"));
  try {
    const schemaDir = path.join(dir, "prisma", "schema");
    mkdirSync(schemaDir, { recursive: true });
    writeFileSync(
      path.join(schemaDir, "base.prisma"),
      `generator client {
  provider = "prisma-client"
  output   = "../generated"
}

datasource db {
  provider = "${provider}"
}
`,
      "utf8",
    );
    writeFileSync(path.join(schemaDir, "fragment.prisma"), fragment, "utf8");
    writeFileSync(
      path.join(dir, "prisma.config.ts"),
      `import { defineConfig } from "prisma/config";
export default defineConfig({
  schema: "prisma/schema",
  datasource: { url: ${JSON.stringify(datasourceUrl)} },
});
`,
      "utf8",
    );
    return runPrisma(
      [
        "migrate",
        "diff",
        "--from-empty",
        "--to-schema",
        schemaDir,
        "--script",
        "--config",
        "prisma.config.ts",
      ],
      dir,
      prismaCli,
      packageRoot,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export function composeAndValidateFragment(
  fragment: string,
  provider: "postgresql" | "sqlite",
  datasourceUrl: string,
  prismaCli?: string,
): void {
  const dir = mkdtempSync(path.join(tmpdir(), "eristack-schema-prisma-val-"));
  try {
    const schemaDir = path.join(dir, "prisma", "schema");
    mkdirSync(schemaDir, { recursive: true });
    writeFileSync(
      path.join(schemaDir, "base.prisma"),
      `generator client {
  provider = "prisma-client"
  output   = "../generated"
}

datasource db {
  provider = "${provider}"
}
`,
      "utf8",
    );
    writeFileSync(path.join(schemaDir, "fragment.prisma"), fragment, "utf8");
    writeFileSync(
      path.join(dir, "prisma.config.ts"),
      `import { defineConfig } from "prisma/config";
export default defineConfig({
  schema: "prisma/schema",
  datasource: { url: ${JSON.stringify(datasourceUrl)} },
});
`,
      "utf8",
    );
    runPrisma(["validate", "--config", "prisma.config.ts"], dir, prismaCli);
    const formatted = runPrisma(
      ["format", "--config", "prisma.config.ts", "--schema", "prisma/schema"],
      dir,
      prismaCli,
    );
    const afterFormat = readFileSync(path.join(schemaDir, "fragment.prisma"), "utf8");
    if (formatted && fragment.replace(/\n\n+/g, "\n\n").trim() !== afterFormat.trim()) {
      runPrisma(["validate", "--config", "prisma.config.ts"], dir, prismaCli);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}