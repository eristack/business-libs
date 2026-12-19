import { normalizeScope } from "@eristack/business/doc-number";

/** @deprecated Moves to @eristack/backseat/modules/doc-number with the group migration (old path stays until then). */
export const DOC_NUMBER_COLLECTIONS = {
  formats: "docNumber.formats",
  sequences: "docNumber.sequences",
} as const;

/** @deprecated Moves to @eristack/backseat/modules/doc-number with the group migration (old path stays until then). */
export function sequenceDocId(
  formatId: string,
  periodKey: string,
  scope?: string,
): string {
  return `${formatId}\0${periodKey}\0${normalizeScope(scope)}`;
}