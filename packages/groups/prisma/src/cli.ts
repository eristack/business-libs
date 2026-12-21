#!/usr/bin/env node
import path from "node:path";
import { composePrismaSchema } from "./schema/compose.js";

function usage() {
  process.stderr.write(
    `Usage: eristack-prisma schema sync <fragment...> --out <schemaDir> [--provider postgresql|sqlite] [--clean]\n`,
  );
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] !== "schema" || args[1] !== "sync") {
    usage();
    process.exit(1);
  }

  const fragments: string[] = [];
  let outDir = "prisma/schema";
  let clean = false;
  let provider: "postgresql" | "sqlite" | undefined;

  for (let i = 2; i < args.length; i++) {
    const arg = args[i]!;
    if (arg === "--out") {
      const next = args[++i];
      if (!next) break;
      outDir = next;
      continue;
    }
    if (arg === "--provider") {
      const next = args[++i];
      if (next !== "postgresql" && next !== "sqlite") {
        process.stderr.write(`--provider must be postgresql or sqlite\n`);
        process.exit(1);
      }
      provider = next;
      continue;
    }
    if (arg === "--clean") {
      clean = true;
      continue;
    }
    if (arg.startsWith("-")) {
      process.stderr.write(`Unknown flag: ${arg}\n`);
      usage();
      process.exit(1);
    }
    fragments.push(arg);
  }

  if (fragments.length === 0) {
    usage();
    process.exit(1);
  }

  const report = composePrismaSchema({
    outDir: path.resolve(outDir),
    fragments,
    provider,
    clean,
    fromDir: process.cwd(),
  });

  for (const { source, dest } of report.copied) {
    process.stdout.write(`synced ${source} → ${dest}\n`);
  }

  if (report.collisions.length > 0) {
    process.stderr.write("Schema collisions detected:\n");
    for (const c of report.collisions) {
      process.stderr.write(
        `  ${c.kind} "${c.name}": ${c.sources.join(", ")}\n`,
      );
    }
    process.exit(2);
  }
}

main().catch((error) => {
  process.stderr.write(String(error instanceof Error ? error.message : error));
  process.stderr.write("\n");
  process.exit(1);
});