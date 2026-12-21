export type Selection = { start: number; end: number };

export function toggleWrap(
  text: string,
  sel: Selection,
  before: string,
  after: string,
): { text: string; selection: Selection } {
  const { start, end } = sel;
  const selected = text.slice(start, end);
  if (
    start >= before.length &&
    text.slice(start - before.length, start) === before &&
    text.slice(end, end + after.length) === after
  ) {
    const next =
      text.slice(0, start - before.length) +
      selected +
      text.slice(end + after.length);
    return {
      text: next,
      selection: { start: start - before.length, end: end - before.length },
    };
  }
  const next = text.slice(0, start) + before + selected + after + text.slice(end);
  return {
    text: next,
    selection: { start: start + before.length, end: end + before.length },
  };
}

export function insertAt(
  text: string,
  pos: number,
  insert: string,
  cursorOffset?: number,
): { text: string; selection: Selection } {
  const next = text.slice(0, pos) + insert + text.slice(pos);
  const c = pos + (cursorOffset ?? insert.length);
  return { text: next, selection: { start: c, end: c } };
}

export function lineRange(text: string, pos: number): { start: number; end: number; line: string } {
  const start = text.lastIndexOf("\n", pos - 1) + 1;
  const endIdx = text.indexOf("\n", pos);
  const end = endIdx === -1 ? text.length : endIdx;
  return { start, end, line: text.slice(start, end) };
}

export function insertBlock(
  text: string,
  sel: Selection,
  block: string,
): { text: string; selection: Selection } {
  const { start } = sel;
  const { start: ls } = lineRange(text, start);
  const prefix = ls === 0 || text[ls - 1] === "\n" ? "" : "\n";
  const insert = `${prefix}${block}\n`;
  return insertAt(text, start, insert, insert.length - 1);
}

export function prefixLines(
  text: string,
  sel: Selection,
  prefix: string,
  unprefix?: string,
): { text: string; selection: Selection } {
  const startLine = text.lastIndexOf("\n", sel.start - 1) + 1;
  const endLine =
    sel.end === text.length
      ? text.length
      : text.indexOf("\n", sel.end) === -1
        ? text.length
        : text.indexOf("\n", sel.end);
  const block = text.slice(startLine, endLine);
  const lines = block.split("\n");
  const allPrefixed = lines.every((l) => l.startsWith(prefix));
  const nextLines = lines.map((l) => {
    if (allPrefixed && unprefix && l.startsWith(unprefix)) {
      return l.slice(unprefix.length);
    }
    if (allPrefixed && l.startsWith(prefix)) {
      return l.slice(prefix.length);
    }
    return prefix + l;
  });
  const nextBlock = nextLines.join("\n");
  const next = text.slice(0, startLine) + nextBlock + text.slice(endLine);
  return { text: next, selection: { start: startLine, end: startLine + nextBlock.length } };
}

const LIST_RE = /^(\s*)([-*+]|\d+\.)\s/;

export function continueListOnEnter(
  text: string,
  cursor: number,
): { text: string; selection: Selection } | null {
  const { start, line } = lineRange(text, cursor);
  const m = line.match(LIST_RE);
  if (!m) return null;
  if (/^(\s*)([-*+]|\d+\.)\s*$/.test(line)) {
    const next = text.slice(0, start) + text.slice(cursor);
    return { text: next, selection: { start, end: start } };
  }
  const indent = m[1] ?? "";
  const marker = m[2] ?? "-";
  let nextMarker = `${marker} `;
  if (/^\d+\.$/.test(marker)) {
    const n = Number.parseInt(marker, 10);
    nextMarker = `${n + 1}. `;
  }
  const insert = `\n${indent}${nextMarker}`;
  return insertAt(text, cursor, insert, insert.length);
}

export function calloutBlock(variant: "note" | "tip" | "warn"): string {
  const tag = variant === "warn" ? "WARN" : variant.toUpperCase();
  return `> [!${tag}]\n> `;
}

export function codeFence(lang: string): string {
  return `\`\`\`${lang}\n\n\`\`\`\n`;
}

export function tableTemplate(): string {
  return `| Col 1 | Col 2 | Col 3 |
| --- | --- | --- |
| | | |
| | | |
| | | |
`;
}

export function footnoteRef(): string {
  return `[^1]`;
}

export function linkMarkdown(label: string, url: string): string {
  return `[${label}](${url})`;
}

export function imageMarkdown(alt: string, url: string): string {
  return `![${alt}](${url})`;
}

export function headingPrefix(depth: 2 | 3): string {
  return `${"#".repeat(depth)} `;
}

export function wordCount(text: string): number {
  const t = text.trim();
  if (!t) return 0;
  return t.split(/\s+/).length;
}

export function lineCount(text: string): number {
  if (!text) return 1;
  return text.split("\n").length;
}