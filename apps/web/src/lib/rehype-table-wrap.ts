import { visit } from "unist-util-visit";
import type { Root } from "hast";

/** Wraps every table in a horizontally scrollable container so wide tables never overflow the page. */
export function rehypeTableWrap() {
  return (tree: Root) => {
    visit(tree, "element", (node, index, parent) => {
      if (node.tagName !== "table" || !parent || typeof index !== "number") return;
      const classes = (parent as { properties?: { className?: unknown } }).properties?.className;
      if (Array.isArray(classes) && classes.includes("prose-table")) return;
      parent.children[index] = {
        type: "element",
        tagName: "div",
        properties: { className: ["prose-table"] },
        children: [node],
      };
      return "skip";
    });
  };
}
