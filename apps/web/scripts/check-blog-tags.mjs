import { remark } from "remark";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import {
  normalizeTag,
  parseTags,
  tagLabel,
} from "../src/lib/blog/tags.ts";
import {
  demoteBlogHeadings,
  extractHeadings,
  readingMinutes,
} from "../src/lib/blog/reading.ts";

function assert(condition, message) {
  if (!condition) {
    console.error(`check-blog-tags: ${message}`);
    process.exit(1);
  }
}

assert(normalizeTag("  Foo Bar_Baz!!  ") === "foo-bar-baz", "normalizeTag basic");
assert(normalizeTag("---") === "", "normalizeTag empty");
assert(
  parseTags("ai, AI, typescript, too-many").length <= 8,
  "parseTags max 8",
);
assert(
  JSON.stringify(parseTags(["ai", "ai", "ux"])) === JSON.stringify(["ai", "ux"]),
  "parseTags dedupe",
);
assert(tagLabel("oauth") === "OAuth", "tagLabel oauth");
assert(tagLabel("nextjs") === "Next.js", "tagLabel nextjs");
assert(tagLabel("custom-topic") === "Custom topic", "tagLabel default");

assert(readingMinutes("```\ncode\n```\n\none two three") >= 1, "readingMinutes min 1");

const sample = demoteBlogHeadings(
  "# Title\n\n## Section\n\n```md\n# not heading\n```\n\n### Sub\n\n## Section\n",
);
const heads = extractHeadings(sample);
const html = String(
  await remark()
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeSlug)
    .use(rehypeStringify)
    .process(sample),
);
const ids = [...html.matchAll(/id="([^"]+)"/g)].map((match) => match[1]);
assert(
  JSON.stringify(heads.map((heading) => heading.id)) === JSON.stringify(ids),
  "extractHeadings ids match rehype-slug",
);

console.log("check-blog-tags: ok");