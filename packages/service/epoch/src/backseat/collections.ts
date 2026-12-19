/**
 * @deprecated Moves to @eristack/backseat/modules/epoch with the group migration (old path stays until then).
 */
export const EPOCH_COLLECTIONS = {
  counters: "epoch.counters",
} as const;

/**
 * @deprecated Moves to @eristack/backseat/modules/epoch with the group migration (old path stays until then).
 */
export function counterDocId(scope: string): string {
  return scope;
}
