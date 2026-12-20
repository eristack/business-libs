import { visit } from "unist-util-visit";
import type { Element, Root } from "hast";

const ANCHOR_HEADINGS = new Set(["h2", "h3", "h4"]);

/** Mono `#` permalink on heading hover (requires `rehype-slug` ids). */
export function rehypeProseHeadingAnchors() {
  return (tree: Root) => {
    visit(tree, "element", (node: Element) => {
      if (!ANCHOR_HEADINGS.has(node.tagName)) return;
      const id = node.properties?.id;
      if (typeof id !== "string" || !id) return;

      const existing = node.properties.className;
      const classes = Array.isArray(existing)
        ? [...existing, "prose-heading"]
        : typeof existing === "string"
          ? [existing, "prose-heading"]
          : ["prose-heading"];

      node.properties.className = classes;

      node.children.unshift({
        type: "element",
        tagName: "a",
        properties: {
          href: `#${id}`,
          className: ["prose-heading-anchor"],
          "aria-hidden": "true",
          tabIndex: -1,
        },
        children: [{ type: "text", value: "#" }],
      });
    });
  };
}