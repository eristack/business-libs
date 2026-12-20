import { remark } from "remark";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypePrettyCode from "rehype-pretty-code";
import rehypeStringify from "rehype-stringify";
import { visit } from "unist-util-visit";
import type { Root } from "hast";
import { ProseWithCopy } from "@/components/docs/prose-with-copy";
import { codeTheme } from "@/lib/code-theme";
import {
  buildDocIndex,
  localeDocHref,
  resolveDocLink,
} from "@/lib/doc-links.mjs";
import { rehypeDocsCallouts } from "@/lib/rehype-docs-callouts";
import { rehypeDocsDiagram } from "@/lib/rehype-docs-diagram";
import { cn } from "@/lib/cn";
import siteDataJson from "@/generated/site-data.json";
import type { AppLocale } from "@/i18n/routing";

const docLinkIndex = buildDocIndex(siteDataJson);
const brokenLinkWarnings = new Set<string>();

type RehypeDocLinkContext = {
  packageSlug?: string;
  docSlug?: string;
  locale?: AppLocale;
};

function rehypeRewriteDocLinks(context: RehypeDocLinkContext) {
  const { packageSlug, docSlug, locale } = context;
  return (tree: Root) => {
    if (!packageSlug || !docSlug) return;
    visit(tree, "element", (node) => {
      if (node.tagName !== "a") return;
      const href = node.properties?.href;
      if (typeof href !== "string") return;

      const resolved = resolveDocLink({
        href,
        packageSlug,
        docSlug,
        index: docLinkIndex,
      });

      if (resolved.kind === "external") {
        if (href.startsWith("http")) {
          node.properties.target = "_blank";
          node.properties.rel = ["noreferrer"];
        }
        return;
      }

      if (resolved.kind === "broken") {
        const key = `${packageSlug}/${docSlug}:${href}`;
        if (!brokenLinkWarnings.has(key)) {
          brokenLinkWarnings.add(key);
          console.warn(
            `[doc-links] broken link in ${packageSlug}/${docSlug}: ${href} (${resolved.reason})`,
          );
        }
        node.tagName = "span";
        delete node.properties.href;
        return;
      }

      const localized = localeDocHref(resolved, locale) ?? resolved.path;
      node.properties.href = localized;
      if (String(node.properties.href).startsWith("http")) {
        node.properties.target = "_blank";
        node.properties.rel = ["noreferrer"];
      }
    });
  };
}

function normalizeDocHeadingTitle(value: string) {
  return value
    .replace(/^@eristack\//i, "")
    .trim()
    .toLowerCase();
}

/** The page header renders the only h1: drop a body h1 that repeats the title, demote any other body h1 (fence-aware). */
export function stripDuplicateLeadingH1(content: string, pageTitle: string) {
  const lines = content.split("\n");
  let inFence = false;
  let dropped = false;
  const out: string[] = [];
  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      out.push(line);
      continue;
    }
    const h1 = !inFence ? line.match(/^#\s+(.+?)\s*$/) : null;
    if (!h1) {
      out.push(line);
      continue;
    }
    if (!dropped && normalizeDocHeadingTitle(h1[1]) === normalizeDocHeadingTitle(pageTitle)) {
      dropped = true;
      continue;
    }
    out.push(`#${line}`);
  }
  return out.join("\n");
}

type MarkdownProps = {
  content: string;
  packageSlug?: string;
  docSlug?: string;
  locale?: AppLocale;
  className?: string;
};

export async function Markdown({
  content,
  packageSlug,
  docSlug,
  locale,
  className,
}: MarkdownProps) {
  const linkContext: RehypeDocLinkContext = { packageSlug, docSlug, locale };

  const file = await remark()
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeSlug)
    .use(rehypeRewriteDocLinks, linkContext)
    .use(rehypeDocsCallouts)
    .use(rehypeDocsDiagram)
    .use(rehypePrettyCode, {
      theme: {
        dark: codeTheme.dark,
        light: codeTheme.light,
      },
      keepBackground: true,
      defaultLang: "ts",
    })
    .use(rehypeStringify)
    .process(content);

  return (
    <ProseWithCopy
      html={String(file)}
      className={cn("prose-docs", className)}
    />
  );
}