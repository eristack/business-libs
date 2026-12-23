// Line diff for the Files tab. LCS on the unmatched middle stays small after the common ends are trimmed.

export type DiffKind = "equal" | "add" | "remove";

export type DiffLine = {
  kind: DiffKind;
  text: string;
  oldLine: number | null;
  newLine: number | null;
};

export type DiffHunk = {
  oldStart: number;
  oldCount: number;
  newStart: number;
  newCount: number;
  lines: DiffLine[];
};

export type LineDiff = {
  hunks: DiffHunk[];
  /** Whether the new text ends with a newline. */
  trailingNewline: boolean;
};

/** Lines of a file. A trailing newline does not add an extra empty line. */
export function fileLines(text: string): string[] {
  if (text.length === 0) return [];
  const lines = text.split("\n");
  if (lines[lines.length - 1] === "") lines.pop();
  return lines;
}

function joinLines(lines: string[], trailingNewline: boolean): string {
  if (lines.length === 0) return trailingNewline ? "\n" : "";
  return lines.join("\n") + (trailingNewline ? "\n" : "");
}

type Edit = { kind: DiffKind; text: string };

function lcsTable(a: string[], b: string[]): Uint32Array[] {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const table = Array.from({ length: rows }, () => new Uint32Array(cols));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    const row = table[i]!;
    const next = table[i + 1]!;
    for (let j = b.length - 1; j >= 0; j -= 1) {
      row[j] = a[i] === b[j] ? next[j + 1]! + 1 : Math.max(next[j]!, row[j + 1]!);
    }
  }
  return table;
}

function lcsEdits(a: string[], b: string[]): Edit[] {
  const table = lcsTable(a, b);
  const edits: Edit[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      edits.push({ kind: "equal", text: a[i]! });
      i += 1;
      j += 1;
    } else if (table[i + 1]![j]! >= table[i]![j + 1]!) {
      edits.push({ kind: "remove", text: a[i]! });
      i += 1;
    } else {
      edits.push({ kind: "add", text: b[j]! });
      j += 1;
    }
  }
  while (i < a.length) {
    edits.push({ kind: "remove", text: a[i]! });
    i += 1;
  }
  while (j < b.length) {
    edits.push({ kind: "add", text: b[j]! });
    j += 1;
  }
  return edits;
}

function editScript(before: string[], after: string[]): Edit[] {
  let start = 0;
  while (start < before.length && start < after.length && before[start] === after[start]) start += 1;
  let endBefore = before.length;
  let endAfter = after.length;
  while (endBefore > start && endAfter > start && before[endBefore - 1] === after[endAfter - 1]) {
    endBefore -= 1;
    endAfter -= 1;
  }
  const prefix = before.slice(0, start).map((text) => ({ kind: "equal" as const, text }));
  const suffix = before.slice(endBefore).map((text) => ({ kind: "equal" as const, text }));
  return [...prefix, ...lcsEdits(before.slice(start, endBefore), after.slice(start, endAfter)), ...suffix];
}

function numbered(edits: Edit[]): DiffLine[] {
  const lines: DiffLine[] = [];
  let oldLine = 1;
  let newLine = 1;
  for (const edit of edits) {
    if (edit.kind === "equal") {
      lines.push({ kind: "equal", text: edit.text, oldLine, newLine });
      oldLine += 1;
      newLine += 1;
    } else if (edit.kind === "remove") {
      lines.push({ kind: "remove", text: edit.text, oldLine, newLine: null });
      oldLine += 1;
    } else {
      lines.push({ kind: "add", text: edit.text, oldLine: null, newLine });
      newLine += 1;
    }
  }
  return lines;
}

function hunkOf(lines: DiffLine[]): DiffHunk {
  const oldLines = lines.filter((line) => line.oldLine !== null);
  const newLines = lines.filter((line) => line.newLine !== null);
  return {
    oldStart: oldLines[0]?.oldLine ?? 0,
    oldCount: oldLines.length,
    newStart: newLines[0]?.newLine ?? 0,
    newCount: newLines.length,
    lines,
  };
}

/** Unified hunks with `context` unchanged lines around each change. */
export function diffLines(before: string, after: string, context = 3): LineDiff {
  const trailingNewline = after.endsWith("\n");
  const lines = numbered(editScript(fileLines(before), fileLines(after)));
  const changed = lines.flatMap((line, index) => (line.kind === "equal" ? [] : [index]));
  if (changed.length === 0) return { hunks: [], trailingNewline };

  const ranges: Array<{ from: number; to: number }> = [];
  for (const index of changed) {
    const from = Math.max(0, index - context);
    const to = Math.min(lines.length - 1, index + context);
    const last = ranges[ranges.length - 1];
    if (last && from <= last.to + 1) last.to = Math.max(last.to, to);
    else ranges.push({ from, to });
  }

  return {
    hunks: ranges.map((range) => hunkOf(lines.slice(range.from, range.to + 1))),
    trailingNewline,
  };
}

/** Rebuild the new text from the old text and the hunks. */
export function applyLineDiff(before: string, diff: LineDiff): string {
  const oldLines = fileLines(before);
  const out: string[] = [];
  let cursor = 0;
  for (const hunk of diff.hunks) {
    const start = hunk.oldStart === 0 ? cursor : hunk.oldStart - 1;
    while (cursor < start) {
      out.push(oldLines[cursor]!);
      cursor += 1;
    }
    for (const line of hunk.lines) {
      if (line.kind === "remove" || line.kind === "equal") cursor += 1;
      if (line.kind === "add" || line.kind === "equal") out.push(line.text);
    }
  }
  while (cursor < oldLines.length) {
    out.push(oldLines[cursor]!);
    cursor += 1;
  }
  return joinLines(out, diff.trailingNewline);
}
