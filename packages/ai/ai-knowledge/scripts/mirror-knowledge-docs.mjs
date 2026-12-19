#!/usr/bin/env node
/**
 * knowledge/*.md is the source of truth; docs/<same>.md is its site copy (docs frontmatter + knowledge body).
 * Writes every mirror that has a docs/ page; --check fails on drift instead.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const knowledgeDir = path.join(pkgRoot, "knowledge");
const docsDir = path.join(pkgRoot, "docs");
const check = process.argv.includes("--check");

const FRONTMATTER = /^---\r?\n[\s\S]*?\r?\n---\r?\n?/;

const stale = [];
let mirrored = 0;
for (const name of fs.readdirSync(knowledgeDir).filter((f) => f.endsWith(".md")).sort()) {
  const docsPath = path.join(docsDir, name);
  if (!fs.existsSync(docsPath)) continue;
  const docs = fs.readFileSync(docsPath, "utf8");
  const frontmatter = docs.match(FRONTMATTER)?.[0];
  if (!frontmatter) {
    stale.push(`docs/${name}: missing title/description frontmatter`);
    continue;
  }
  const body = fs.readFileSync(path.join(knowledgeDir, name), "utf8").replace(/\r\n/g, "\n").trim();
  const next = `${frontmatter.trimEnd()}\n\n${body}\n`;
  mirrored += 1;
  if (next === docs) continue;
  if (check) stale.push(`docs/${name} differs from knowledge/${name}`);
  else fs.writeFileSync(docsPath, next);
}

if (stale.length > 0) {
  console.error("knowledge → docs mirrors are stale (run pnpm sync):");
  for (const line of stale) console.error(`  - ${line}`);
  process.exit(1);
}
console.log(`OK — ${mirrored} knowledge guides mirrored to docs/`);
