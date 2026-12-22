/**
 * Captured from Playwright 1.66.1 `locator.ariaSnapshot()` on the fixture site
 * (`page.locator("main").or(page.locator("body")).first()`), default mode:
 *
 * - YAML list, two-space indent, nodes as `- role`, `- role "name"`, `- role [attr]`,
 *   `- role "name" [attr]`, or `- role: inline text`. A trailing `:` means children follow.
 * - Link accessible names are followed by a child property line `- /url: /path` (hash/query kept).
 * - Headings: `- heading "Title" [level=1]`. Required fields: `- textbox "Name" [required]`.
 * - Selected tabs/options: `[selected]`. Combobox children are `- option "Admin"`.
 * - Tables: `table` → `rowgroup` → `row "…"` → `columnheader` / `cell` with data names.
 * - Label text shows up as sibling `- text: Name` next to the control.
 * - `listitem: Ada Lovelace` inlines the item text; linked items nest `- link "Item 1"`.
 * - Password inputs snapshot as `textbox "Password"`.
 *
 * Reduction keeps control/nav names, strips data names, drops `/url` and inline text,
 * keeps heading level only, then collapses identical sibling subtrees.
 */

const KEEP_NAME_ROLES = new Set([
  "button",
  "tab",
  "menuitem",
  "textbox",
  "combobox",
  "checkbox",
  "radio",
  "switch",
]);

type AriaNode = {
  indent: number;
  role: string;
  name?: string;
  attrs: string[];
  children: AriaNode[];
};

function parseName(raw: string): { name?: string; rest: string } {
  if (!raw.startsWith('"')) return { rest: raw };
  let i = 1;
  let name = "";
  while (i < raw.length) {
    const ch = raw[i];
    if (ch === "\\" && i + 1 < raw.length) {
      name += raw[i + 1];
      i += 2;
      continue;
    }
    if (ch === '"') {
      return { name, rest: raw.slice(i + 1).trim() };
    }
    name += ch;
    i += 1;
  }
  return { name, rest: "" };
}

function parseAttrs(rest: string): string[] {
  const attrs: string[] = [];
  const re = /\[([^\]]+)\]/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(rest))) {
    if (match[1]) attrs.push(match[1]);
  }
  return attrs;
}

function parseLine(line: string): AriaNode | { property: true } | null {
  const match = /^(\s*)- (.+)$/.exec(line);
  if (!match) return null;
  const indent = match[1]?.length ?? 0;
  let body = (match[2] ?? "").trim();
  if (body.startsWith("/")) return { property: true };

  if (body.endsWith(":")) body = body.slice(0, -1).trim();

  let role = body;
  let name: string | undefined;
  let rest = "";

  const named = /^([A-Za-z][\w-]*)\s+(".*)$/.exec(body);
  if (named) {
    role = named[1] ?? role;
    const parsed = parseName(named[2] ?? "");
    name = parsed.name;
    rest = parsed.rest;
  } else {
    const plain = /^([A-Za-z][\w-]*)(?::\s*(.*))?$/.exec(body);
    if (plain) {
      role = plain[1] ?? role;
      rest = (plain[2] ?? "").trim();
      const attrOnly = /^(\[[^\]]+\])+/.exec(body.slice(role.length).trim());
      if (attrOnly) rest = body.slice(role.length).trim();
    } else {
      const withAttrs = /^([A-Za-z][\w-]*)\s+(\[.*)$/.exec(body);
      if (withAttrs) {
        role = withAttrs[1] ?? role;
        rest = withAttrs[2] ?? "";
      }
    }
  }

  return {
    indent,
    role,
    name,
    attrs: parseAttrs(rest.startsWith(":") ? "" : rest),
    children: [],
  };
}

function parseSnapshot(yaml: string): AriaNode[] {
  const roots: AriaNode[] = [];
  const stack: AriaNode[] = [];

  for (const line of yaml.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const parsed = parseLine(line);
    if (!parsed || "property" in parsed) continue;

    while (stack.length > 0 && (stack[stack.length - 1]?.indent ?? 0) >= parsed.indent) {
      stack.pop();
    }
    const parent = stack[stack.length - 1];
    if (parent) parent.children.push(parsed);
    else roots.push(parsed);
    stack.push(parsed);
  }
  return roots;
}

function keepName(role: string, inNavigation: boolean): boolean {
  if (role === "link") return inNavigation;
  return KEEP_NAME_ROLES.has(role);
}

function reduceName(name: string): string | undefined {
  if (name.length > 40) return undefined;
  return name.replace(/\d/g, "#");
}

function headingLevel(attrs: string[]): string | undefined {
  return attrs.find((attr) => attr.startsWith("level="));
}

function reduceNode(node: AriaNode, inNavigation: boolean): AriaNode {
  const nextInNav = inNavigation || node.role === "navigation";
  const reduced: AriaNode = {
    indent: node.indent,
    role: node.role,
    attrs: [],
    children: node.children.map((child) => reduceNode(child, nextInNav)),
  };
  if (node.role === "heading") {
    const level = headingLevel(node.attrs);
    if (level) reduced.attrs = [level];
  }
  if (node.name && keepName(node.role, inNavigation)) {
    const name = reduceName(node.name);
    if (name !== undefined) reduced.name = name;
  }
  return reduced;
}

function serializeNode(node: AriaNode, indent: number): string[] {
  const pad = " ".repeat(indent);
  let line = `${pad}- ${node.role}`;
  if (node.name !== undefined) line += ` "${node.name}"`;
  for (const attr of node.attrs) line += ` [${attr}]`;
  if (node.children.length > 0) {
    line += ":";
    return [line, ...node.children.flatMap((child) => serializeNode(child, indent + 2))];
  }
  return [line];
}

function subtreeKey(node: AriaNode): string {
  return serializeNode(node, 0).join("\n");
}

function collapse(nodes: AriaNode[]): AriaNode[] {
  const collapsed: AriaNode[] = [];
  for (const node of nodes) {
    const next: AriaNode = { ...node, children: collapse(node.children) };
    const prev = collapsed[collapsed.length - 1];
    if (prev && subtreeKey(prev) === subtreeKey(next)) continue;
    collapsed.push(next);
  }
  return collapsed;
}

/** Reduce an aria snapshot YAML string to a structural skeleton. */
export function reduceSkeleton(ariaSnapshot: string): string {
  const tree = parseSnapshot(ariaSnapshot).map((node) => reduceNode(node, false));
  return collapse(tree)
    .flatMap((node) => serializeNode(node, 0))
    .join("\n");
}
