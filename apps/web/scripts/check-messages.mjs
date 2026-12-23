import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const enDir = path.join(root, "messages/en");
const idDir = path.join(root, "messages/id");

const MESSAGE_FILES = [
  "common",
  "home",
  "philosophy",
  "agents",
  "docs",
  "cli",
  "cli-picture",
  "cli-screens",
  "cli-files",
  "cli-data",
  "cli-terminal",
  "cli-more",
  "blog",
  "community",
  "work",
  "roadmap",
  "errors",
  "merch",
];

function flattenKeys(value, prefix = "") {
  /** @type {string[]} */
  const keys = [];
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    keys.push(prefix);
    return keys;
  }
  for (const [key, child] of Object.entries(value)) {
    const next = prefix ? `${prefix}.${key}` : key;
    keys.push(...flattenKeys(child, next));
  }
  return keys;
}

function collectEmptyPaths(value, prefix = "") {
  /** @type {string[]} */
  const paths = [];
  if (typeof value === "string") {
    if (value.trim().length === 0 && prefix) paths.push(prefix);
    return paths;
  }
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return paths;
  }
  for (const [key, child] of Object.entries(value)) {
    const next = prefix ? `${prefix}.${key}` : key;
    paths.push(...collectEmptyPaths(child, next));
  }
  return paths;
}

let failed = false;

for (const name of MESSAGE_FILES) {
  const enPath = path.join(enDir, `${name}.json`);
  const idPath = path.join(idDir, `${name}.json`);
  if (!fs.existsSync(enPath) || !fs.existsSync(idPath)) {
    console.error(`Missing message file: ${name}.json (en and id required)`);
    failed = true;
    continue;
  }

  const en = JSON.parse(fs.readFileSync(enPath, "utf8"));
  const id = JSON.parse(fs.readFileSync(idPath, "utf8"));

  const enKeys = new Set(flattenKeys(en).filter(Boolean));
  const idKeys = new Set(flattenKeys(id).filter(Boolean));

  const missingInId = [...enKeys].filter((key) => !idKeys.has(key));
  const missingInEn = [...idKeys].filter((key) => !enKeys.has(key));

  if (missingInId.length > 0 || missingInEn.length > 0) {
    console.error(`Message key mismatch in ${name}.json`);
    if (missingInId.length > 0) {
      console.error("  Missing in id:", missingInId.join(", "));
    }
    if (missingInEn.length > 0) {
      console.error("  Missing in en:", missingInEn.join(", "));
    }
    failed = true;
  }

  const emptyEn = collectEmptyPaths(en);
  const emptyId = collectEmptyPaths(id);
  if (emptyEn.length > 0 || emptyId.length > 0) {
    console.error(`Empty message values in ${name}.json`);
    if (emptyEn.length > 0) console.error("  en:", emptyEn.join(", "));
    if (emptyId.length > 0) console.error("  id:", emptyId.join(", "));
    failed = true;
  }
}

if (failed) process.exit(1);
console.log("messages: en/id parity per file, no empty values");