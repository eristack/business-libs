/** Normalize Prisma `DateTime` reads to ISO strings for store ports. */
export function isoFromPrisma(value: Date | string | null | undefined): string | null {
  if (value == null) return null;
  return typeof value === "string" ? value : value.toISOString();
}

export function dateFromIso(iso: string | null | undefined): Date | null | undefined {
  if (iso == null) return iso;
  return new Date(iso);
}