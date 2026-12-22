#!/usr/bin/env node
import { paritySiblings } from "./parity-siblings.js";
import path from "node:path";
import { loadSchemaConfig } from "./db/config-load.js";
import { resolveConfigModulePath } from "./db/import-specifier.js";
import { loadDefinitionIr } from "./db/definition-load.js";
import { resolveRelations } from "./db/relations.js";
import { compareSqliteInterop } from "./db/parity/compare-sqlite.js";

async function main(): Promise<number> {
  const cwd = process.argv[2] ? path.resolve(process.argv[2]) : process.cwd();
  const config = process.argv[3] || undefined;
  const loaded = await loadSchemaConfig({ cwd, configPath: config });
  let failed = false;
  const sets = resolveRelations(
    await Promise.all(loaded.outputs.map((o) => loadDefinitionIr(o.definition))),
  );
  for (const [i, output] of loaded.outputs.entries()) {
    if (!output.prisma) continue;
    const ir = sets[i]!;
    const report = await compareSqliteInterop({
      tables: ir,
      siblings: paritySiblings(
        sets,
        loaded.outputs.map((o) => o.prisma?.modelNames),
        i,
      ),
      modelNames: output.prisma?.modelNames,
      packageRoot: cwd,
      idColumn: output.drizzle?.idColumn
        ? {
            ...output.drizzle.idColumn,
            module: resolveConfigModulePath(loaded.configDir, output.drizzle.idColumn.module),
          }
        : undefined,
    });
    if (report.ok) continue;
    failed = true;
    process.stderr.write(`sqlite interop differences for ${output.definition}:\n`);
    for (const d of report.differences) {
      process.stderr.write(`  ${d}\n`);
    }
  }
  return failed ? 1 : 0;
}

main()
  .then((code) => process.exit(code))
  .catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  });