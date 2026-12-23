import { CliError } from "./errors.js";
import { ensureTrailingNewline, normalizeNewlines } from "./hash.js";

export type MarkerPatch = {
  file: string;
  marker: string;
  insert: string;
};

/**
 * Insert `insert` on the line after `marker`. Idempotent: if that insert block
 * already follows this marker, the file is left unchanged. The same insert text
 * on a different marker still applies. Marker patches never rewrite AST.
 */
export function applyMarkerPatch(content: string, patch: MarkerPatch): string {
  const source = normalizeNewlines(content);
  const insert = ensureTrailingNewline(patch.insert).replace(/\n$/, "");
  const lines = source.split("\n");
  const index = lines.findIndex((line) => line.includes(patch.marker));
  if (index === -1) {
    throw new CliError(
      "CONSTRAINT_VIOLATED",
      `Marker ${patch.marker} not found in ${patch.file}`,
    );
  }
  const insertLines = insert.split("\n");
  const already = insertLines.every(
    (line, offset) => lines[index + 1 + offset] === line,
  );
  if (already) {
    return ensureTrailingNewline(source);
  }
  lines.splice(index + 1, 0, ...insertLines);
  return ensureTrailingNewline(lines.join("\n"));
}

export function markerPatchKey(patch: MarkerPatch): string {
  return JSON.stringify([patch.file, patch.marker, patch.insert]);
}

/**
 * Two layers may need the same lines (magic link and messaging share the comms
 * tables). They ship the same patch, and it is applied once.
 */
export function uniquePatches<T extends MarkerPatch>(patches: T[]): T[] {
  const seen = new Set<string>();
  return patches.filter((patch) => {
    const key = markerPatchKey(patch);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function applyMarkerPatches(
  files: Record<string, string>,
  patches: MarkerPatch[],
): Record<string, string> {
  const next = { ...files };
  for (const patch of uniquePatches(patches)) {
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
