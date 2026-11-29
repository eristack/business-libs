#!/usr/bin/env node
/**
 * Shorten AGENTS.md intent `for:` lines after `intent install --map`.
 * The generator writes the full skill description; this keeps the first sentence
 * so every agent turn does not load 133 paragraphs. Ids and load commands stay.
 *
 * Usage: node scripts/compact-agents-intent.mjs [--check]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const agentsPath = path.join(repoRoot, "AGENTS.md");
const check = process.argv.includes("--check");
const MAX = 200;

const start = "<!-- intent-skills:start -->";
const end = "<!-- intent-skills:end -->";

function shorten(text) {
  const sentence = text.split(/(?<=\.)\s/)[0] ?? text;
  if (sentence.length <= MAX) return sentence;
  const cut = sentence.slice(0, MAX);
  const word = cut.replace(/\s+\S*$/, "").trim();
  return word.length > 40 ? word : cut.trim();
}

function compactBlock(block) {
  return block.replace(/^(\s*for: ")(.*)"[ \t]*$/gm, (_line, prefix, body) => {
    return `${prefix}${shorten(body)}"`;
  });
}

const text = fs.readFileSync(agentsPath, "utf8");
const i0 = text.indexOf(start);
const i1 = text.indexOf(end);
if (i0 < 0 || i1 < 0 || i1 <= i0) {
  console.error("AGENTS.md missing intent-skills markers");
  process.exit(1);
}
const block = text.slice(i0 + start.length, i1);
const nextBlock = compactBlock(block);
const next = text.slice(0, i0 + start.length) + nextBlock + text.slice(i1);

const long = [...nextBlock.matchAll(/^\s*for: "(.*)"\s*$/gm)].filter(
  (match) => match[1].length > MAX,
);
if (long.length > 0) {
  console.error(`compact-agents-intent: ${long.length} for: line(s) still over ${MAX} chars`);
  process.exit(1);
}

if (check) {
  if (next !== text) {
    console.error("AGENTS.md intent blurbs are long. Run: pnpm agents:map");
    process.exit(1);
  }
  console.log("compact-agents-intent: OK");
  process.exit(0);
}

if (next === text) {
  console.log("compact-agents-intent: already compact");
  process.exit(0);
}
fs.writeFileSync(agentsPath, next);
console.log("compact-agents-intent: shortened intent blurbs");
