/** Groups items by layer, keeping the order each layer first appears. */
export function groupByLayer<T extends { layer: string }>(items: T[]): Array<{ layer: string; items: T[] }> {
  const groups: Array<{ layer: string; items: T[] }> = [];
  const index = new Map<string, number>();
  for (const item of items) {
    const at = index.get(item.layer);
    if (at === undefined) {
      index.set(item.layer, groups.length);
      groups.push({ items: [item], layer: item.layer });
    } else groups[at]!.items.push(item);
  }
  return groups;
}

export function markOf(
  name: string,
  change: { added: string[]; changed: string[]; removed: string[] } | null,
): "+" | "~" | "−" | null {
  if (!change) return null;
  if (change.added.includes(name)) return "+";
  if (change.changed.includes(name)) return "~";
  if (change.removed.includes(name)) return "−";
  return null;
}
