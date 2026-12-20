#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildDocIndex, resolveDocLink } from "../src/lib/doc-links.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(root, "../..");
const dataPath = path.join(root, "src/generated/site-data.json");

/** @param {string} markdown */
function extractMarkdownLinks(markdown) {
  /** @type {string[]} */
  const links = [];
  const fence = /^(```+|~~~+)/;
  let inFence = false;

  for (const line of markdown.split("\n")) {
    const trimmed = line.trimStart();
    if (fence.test(trimmed)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    const re = /\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
    let match;
    while ((match = re.exec(line)) !== null) {
      links.push(match[1]);
    }
  }

  return links;
}

/** @param {string} packageSlug @param {string} slug */
function docFilePath(packageSlug, slug, directory) {
  const docsDir = path.join(repoRoot, directory, "docs");
  const flat = path.join(docsDir, `${slug}.md`);
  if (fs.existsSync(flat)) return flat;
  return path.join(docsDir, slug, "index.md");
}

function main() {
  if (!fs.existsSync(dataPath)) {
    console.error("Missing site-data.json — run: node tooling/sync/web-data.mjs");
    process.exit(1);
  }

  const siteData = JSON.parse(fs.readFileSync(dataPath, "utf8"));
  const index = buildDocIndex(siteData);
  /** @type {Array<{ package: string, slug: string, href: string, reason: string }>} */
  const broken = [];

  for (const pkg of siteData.packages) {
    if (!pkg?.slug || !Array.isArray(pkg.docPages) || !pkg.directory) continue;

    for (const page of pkg.docPages) {
      if (typeof page?.slug !== "string") continue;
      const filePath = docFilePath(pkg.slug, page.slug, pkg.directory);
      if (!fs.existsSync(filePath)) {
        broken.push({
          package: pkg.slug,
          slug: page.slug,
          href: "(missing file)",
          reason: `doc file not found: ${filePath}`,
        });
        continue;
      }

      const markdown = fs.readFileSync(filePath, "utf8");
      for (const href of extractMarkdownLinks(markdown)) {
        const resolved = resolveDocLink({
          href,
          packageSlug: pkg.slug,
          docSlug: page.slug,
          index,
        });
        if (resolved.kind === "broken") {
          broken.push({
            package: pkg.slug,
            slug: page.slug,
            href,
            reason: resolved.reason,
          });
        }
      }
    }
  }

  if (broken.length > 0) {
    console.error(`Found ${broken.length} broken doc link(s):\n`);
    for (const row of broken) {
      console.error(
        `  ${row.package}/${row.slug}: ](${row.href}) — ${row.reason}`,
      );
    }
    process.exit(1);
  }

  console.log("OK — all in-package doc links resolve");
}

main();