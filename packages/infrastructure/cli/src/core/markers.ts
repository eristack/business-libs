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
  const lines = normalizeNewlines(content).split("\n");
  insertAfterMarker(lines, patch);
  return ensureTrailingNewline(lines.join("\n"));
}

/**
 * Insert into `lines` in place. Returns where the inserted lines start and how
 * many there are, or null when they already follow the marker.
 */
export function insertAfterMarker(
  lines: string[],
  patch: MarkerPatch,
): { index: number; count: number } | null {
  const insertLines = ensureTrailingNewline(patch.insert).replace(/\n$/, "").split("\n");
  const marker = lines.findIndex((line) => line.includes(patch.marker));
  if (marker === -1) {
    throw new CliError(
      "CONSTRAINT_VIOLATED",
      `Marker ${patch.marker} not found in ${patch.file}`,
    );
  }
  const index = marker + 1;
  if (insertLines.every((line, offset) => lines[index + offset] === line)) return null;
  lines.splice(index, 0, ...insertLines);
  return { count: insertLines.length, index };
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
