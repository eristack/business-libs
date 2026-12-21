import { remark } from "remark";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypePrettyCode from "rehype-pretty-code";
import rehypeStringify from "rehype-stringify";
import { visit } from "unist-util-visit";
import type { Root } from "hast";
import { codeTheme } from "@/lib/code-theme";
import { rehypeDocsCallouts } from "@/lib/rehype-docs-callouts";
import { rehypeTableWrap } from "@/lib/rehype-table-wrap";
import { rehypeDocsDiagram } from "@/lib/rehype-docs-diagram";
import { rehypeProseHeadingAnchors } from "@/lib/rehype-prose-heading-anchors";

function rehypeSpecimenCodeFigures() {
  return (tree: Root) => {
    visit(tree, "element", (node) => {
      if (node.tagName !== "figure") return;
      const props = node.properties ?? {};
      const isPretty =
        props.dataRehypePrettyCodeFigure !== undefined ||
        props["data-rehype-pretty-code-figure"] !== undefined;
      if (!isPretty) return;

      const existing = props.className;
      const classes: string[] = [];
      if (Array.isArray(existing)) {
        for (const item of existing) classes.push(String(item));
      } else if (existing != null) {
        classes.push(String(existing));
      }
      node.properties = {
        ...props,
        className: [...new Set([...classes, "specimen", "docs-code-block"])],
      };
    });
  };
}

/** Blog-safe markdown → HTML (no raw HTML; same rehype stack as public blog). */
export async function renderBlogMarkdownHtml(content: string): Promise<string> {
  const file = await remark()
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeSlug)
    .use(rehypeProseHeadingAnchors)
    .use(rehypeDocsCallouts)
    .use(rehypeTableWrap)
    .use(rehypeDocsDiagram)
    .use(rehypePrettyCode, {
      theme: {
        dark: codeTheme.dark,
        light: codeTheme.light,
      },
      keepBackground: false,
      defaultLang: "ts",
    })
    .use(rehypeSpecimenCodeFigures)
    .use(rehypeStringify)
    .process(content);

  return String(file);
}