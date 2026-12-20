import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const blogDir = path.join(root, "content/blog");

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    return { data: {} };
  }
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf(":");
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    let value = trimmed.slice(idx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    data[key] = value;
  }
  return { data };
}

function fail(message) {
  console.error(`check-blog-content: ${message}`);
  process.exit(1);
}

if (!fs.existsSync(blogDir)) {
  console.log("check-blog-content: no content/blog directory (ok).");
  process.exit(0);
}

/** @type {Map<string, Set<string>>} */
const slugsByLocale = new Map([
  ["en", new Set()],
  ["id", new Set()],
]);

const enSlugs = new Set(
  fs
    .readdirSync(blogDir)
    .filter((file) => file.endsWith(".md") && !file.endsWith(".id.md"))
    .map((file) => file.replace(/\.md$/, "")),
);

for (const file of fs.readdirSync(blogDir)) {
  let locale;
  let slug;
  if (file.endsWith(".id.md")) {
    locale = "id";
    slug = file.replace(/\.id\.md$/, "");
  } else if (file.endsWith(".md")) {
    locale = "en";
    slug = file.replace(/\.md$/, "");
  } else {
    continue;
  }

  const raw = fs.readFileSync(path.join(blogDir, file), "utf8");
  const { data } = parseFrontmatter(raw);

  if (!data.title?.trim()) {
    fail(`${file} is missing frontmatter title`);
  }
  if (!data.description?.trim()) {
    fail(`${file} is missing frontmatter description`);
  }
  if (!data.date?.trim() || !DATE_RE.test(data.date.trim())) {
    fail(`${file} needs frontmatter date YYYY-MM-DD`);
  }

  const localeSet = slugsByLocale.get(locale);
  if (localeSet?.has(slug)) {
    fail(`duplicate slug "${slug}" for locale ${locale}`);
  }
  localeSet?.add(slug);

  if (locale === "id" && !enSlugs.has(slug)) {
    fail(`${file} has no English counterpart ${slug}.md`);
  }
}

console.log("check-blog-content: ok");