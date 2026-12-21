/** Documented Postgres DDL gaps skipped in manifest parity (none when IR matches generators). */
export const KNOWN_DIFFS: ReadonlyArray<{ table: string; reason: string }> = [];