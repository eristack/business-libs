import { CliError } from "./errors.js";
import { ensureTrailingNewline, normalizeNewlines } from "./hash.js";

export type MarkerPatch = {
  file: string;
  marker: string;
  insert: string;
};

/**
 * Insert `insert` on the line after `marker`. Idempotent: if the insert block
 * is already present, the file is left unchanged. Marker patches never rewrite AST.
 */
export function applyMarkerPatch(content: string, patch: MarkerPatch): string {
  const source = normalizeNewlines(content);
  const insert = ensureTrailingNewline(patch.insert).replace(/\n$/, "");
  if (source.includes(insert) && source.includes(patch.marker)) {
    return ensureTrailingNewline(source);
  }
  const lines = source.split("\n");
  const index = lines.findIndex((line) => line.includes(patch.marker));
  if (index === -1) {
    throw new CliError(
      "CONSTRAINT_VIOLATED",
      `Marker ${patch.marker} not found in ${patch.file}`,
    );
  }
  const insertLines = insert.split("\n");
  lines.splice(index + 1, 0, ...insertLines);
  return ensureTrailingNewline(lines.join("\n"));
}

export function applyMarkerPatches(
  files: Record<string, string>,
  patches: MarkerPatch[],
): Record<string, string> {
  const next = { ...files };
  for (const patch of patches) {
    const current = next[patch.file];
    if (current === undefined) {
      throw new CliError(
        "CONSTRAINT_VIOLATED",
        `Patch target ${patch.file} is missing`,
      );
    }
    next[patch.file] = applyMarkerPatch(current, patch);
  }
  return next;
}
