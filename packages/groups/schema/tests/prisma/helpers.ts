import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../..");

export function locatePrismaCli(): string {
  const candidates = [
    path.join(REPO_ROOT, "node_modules", ".bin", "prisma"),
    path.join(REPO_ROOT, "packages/groups/prisma/node_modules/.bin/prisma"),
    path.join(REPO_ROOT, "packages/groups/schema/node_modules/.bin/prisma"),
    path.join(REPO_ROOT, "tooling/test-harness/node_modules/.bin/prisma"),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  throw new Error("prisma CLI not found");
}

export function runPrisma(args: string[], cwd: string): string {
  const prisma = locatePrismaCli();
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

export function composeAndValidateFragment(
  fragment: string,
  provider: "postgresql" | "sqlite",
  datasourceUrl: string,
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
    runPrisma(["validate", "--config", "prisma.config.ts"], dir);
    const formatted = runPrisma(
      ["format", "--config", "prisma.config.ts", "--schema", "prisma/schema"],
      dir,
    );
    const afterFormat = readFileSync(path.join(schemaDir, "fragment.prisma"), "utf8");
    if (formatted && fragment.replace(/\n\n+/g, "\n\n").trim() !== afterFormat.trim()) {
      // format may reorder; ensure fragment still validates after format
      runPrisma(["validate", "--config", "prisma.config.ts"], dir);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export function prismaMigrateDiffScript(
  fragment: string,
  provider: "postgresql" | "sqlite",
  datasourceUrl: string,
): string {
  const dir = mkdtempSync(path.join(tmpdir(), "eristack-schema-prisma-diff-"));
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
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}