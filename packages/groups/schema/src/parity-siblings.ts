import type { TableSetIR } from "./db/ir.js";

/**
 * Sibling table sets for parity: the other sets of the config, minus any set that defines a table
 * the own set (or an earlier sibling) already defines. One package can declare the same tables
 * twice (a combined set for Prisma, per-table sets for Drizzle); passing both would emit each
 * model twice and Prisma rejects duplicate model and constraint names.
 */
export function paritySiblings<M>(
  sets: readonly TableSetIR[],
  modelNames: readonly M[],
  index: number,
): { set: TableSetIR; modelNames: M }[] {
  const seen = new Set(Object.keys(sets[index]!.tables));
  const result: { set: TableSetIR; modelNames: M }[] = [];
  for (const [j, set] of sets.entries()) {
    if (j === index) continue;
    const keys = Object.keys(set.tables);
    if (keys.some((key) => seen.has(key))) continue;
    for (const key of keys) seen.add(key);
    result.push({ set, modelNames: modelNames[j]! });
  }
  return result;
}
