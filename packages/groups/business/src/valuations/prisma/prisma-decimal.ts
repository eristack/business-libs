/** Map Prisma `Decimal` (or sqlite string) to port-layer decimal strings. */
export function decimalStringFromPrisma(
  value: { toString(): string } | string | null | undefined,
): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "string") return value;
  return value.toString();
}