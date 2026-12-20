import { normalizeTag, parseTags } from "@/lib/blog/tags";

/** Chip input helpers for the admin tag field (not display normalization). */

export function addTagFromInput(
  tags: string[],
  raw: string,
): { tags: string[]; remainder: string } {
  const parts = raw.split(",");
  const toAdd =
    parts.length > 1 ? parts.slice(0, -1) : parts[0]?.includes(" ") ? [parts[0]!] : [];
  let remainder = parts.length > 1 ? parts[parts.length - 1]! : raw;
  let next = [...tags];
  if (parts.length === 1 && !raw.includes(",")) {
    const tag = normalizeTag(raw.trim());
    if ((tag && raw.trim().endsWith(" ")) || raw.includes(",")) {
      if (tag) next = parseTags([...next, tag]);
      remainder = "";
    }
    return { tags: next, remainder };
  }
  for (const p of toAdd) {
    const tag = normalizeTag(p);
    if (tag) next = parseTags([...next, tag]);
  }
  return { tags: next, remainder };
}

export function removeLastTag(tags: string[]): string[] {
  return tags.slice(0, -1);
}