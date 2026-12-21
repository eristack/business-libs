#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const blogDir = path.join(root, "content/blog");

const LINK_PATTERNS = [
  /href="\/blog\/([a-z0-9][a-z0-9-]+)"/g,
  /href='\/blog\/([a-z0-9][a-z0-9-]+)'/g,
  /href=\{"\/blog\/([a-z0-9][a-z0-9-]+)"\}/g,
  /\]\(\/blog\/([a-z0-9][a-z0-9-]+)/g,
  /"\/blog\/([a-z0-9][a-z0-9-]+)"/g,
];

function listEnBlogSlugs() {
  if (!fs.existsSync(blogDir)) return new Set();
  return new Set(
    fs
      .readdirSync(blogDir)
      .filter((file) => file.endsWith(".md") && !file.endsWith(".id.md"))
      .map((file) => file.replace(/\.md$/, "")),
  );
}

/** @param {string} dir */
function walkFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.name === "node_modules" || entry.name === ".next") continue;
    if (entry.isDirectory()) walkFiles(full, out);
    else if (/\.(tsx?|json|md)$/.test(entry.name)) out.push(full);
  }
  return out;
}

function collectLinkedSlugs() {
  /** @type {Set<string>} */
  const slugs = new Set();
  const scanRoots = [
    path.join(root, "src"),
    path.join(root, "messages"),
    path.join(root, "content"),
  ];

  for (const scanRoot of scanRoots) {
    if (!fs.existsSync(scanRoot)) continue;
    for (const file of walkFiles(scanRoot)) {
      if (file.includes(`${path.sep}admin${path.sep}`)) continue;
      const text = fs.readFileSync(file, "utf8");
      for (const pattern of LINK_PATTERNS) {
        pattern.lastIndex = 0;
        let match;
        while ((match = pattern.exec(text)) !== null) {
          slugs.add(match[1]);
        }
      }
    }
  }
  return slugs;
}

function main() {
  const enSlugs = listEnBlogSlugs();
  const linked = collectLinkedSlugs();
  /** @type {string[]} */
  const missing = [];

  for (const slug of linked) {
    if (!enSlugs.has(slug)) {
      missing.push(slug);
    }
  }

  if (missing.length > 0) {
    console.error("check-blog-links: linked blog slug has no content/blog/<slug>.md:");
    for (const slug of missing.sort()) {
      console.error(`  - ${slug}`);
    }
    process.exit(1);
  }

  console.log(`check-blog-links: ${linked.size} linked slug(s) resolve to markdown`);
}

main();