import type { TableIR, TableSetIR } from "../ir.js";
import { defaultModelName } from "./naming.js";
import { emitModel } from "./emit-model.js";
import { buildPrismaRelationContext } from "./relations.js";
import {
  DEFAULT_MODEL_PREFIX,
  DEFAULT_PRISMA_HEADER,
  type GeneratePrismaFragmentOptions,
} from "./types.js";

export function resolveModelName(
  options: GeneratePrismaFragmentOptions,
  area: string,
  tableKey: string,
  table: TableIR,
): string {
  const prefix = options.modelPrefix ?? DEFAULT_MODEL_PREFIX;
  const explicit =
    options.modelNames?.[tableKey] ?? options.modelNames?.[table.name];
  if (explicit !== undefined) return explicit;
  return defaultModelName(prefix, area, tableKey);
}

function isTableSetIr(
  input: TableSetIR | readonly TableIR[],
): input is TableSetIR {
  return !Array.isArray(input);
}

function tablesFromInput(
  input: TableSetIR | readonly TableIR[],
): { area: string; entries: ReadonlyArray<readonly [string, TableIR]> } {
  if (isTableSetIr(input)) {
    return {
      area: input.area,
      entries: Object.entries(input.tables),
    };
  }
  return {
    area: "",
    entries: input.map((t) => [t.name, t] as const),
  };
}

export function generatePrismaFragment(
  input: TableSetIR | readonly TableIR[],
  options: GeneratePrismaFragmentOptions,
): string {
  const header = options.header ?? DEFAULT_PRISMA_HEADER;
  const { area, entries } = tablesFromInput(input);

  const sorted = [...entries].sort((a, b) => {
    const nameA = resolveModelName(options, area, a[0], a[1]);
    const nameB = resolveModelName(options, area, b[0], b[1]);
    return nameA.localeCompare(nameB);
  });

  const ctx =
    options.relations ??
    (isTableSetIr(input)
      ? buildPrismaRelationContext([
          { set: input, modelPrefix: options.modelPrefix, modelNames: options.modelNames },
        ])
      : undefined);
  const blocks = sorted.map(([key, table]) =>
    emitModel(
      resolveModelName(options, area, key, table),
      table,
      options.provider,
      ctx ? { ctx, area, tableKey: key } : undefined,
    ),
  );

  return [header, ...blocks].join("\n\n") + "\n";
}