import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const enPath = path.join(root, "messages/en.json");
const idPath = path.join(root, "messages/id.json");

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

function isEmptyLeaf(value) {
  if (typeof value === "string") {
    return value.trim().length === 0;
  }
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  return Object.values(value).some((child) => isEmptyLeaf(child));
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

const en = JSON.parse(fs.readFileSync(enPath, "utf8"));
const id = JSON.parse(fs.readFileSync(idPath, "utf8"));

const enKeys = new Set(flattenKeys(en).filter(Boolean));
const idKeys = new Set(flattenKeys(id).filter(Boolean));

const missingInId = [...enKeys].filter((key) => !idKeys.has(key));
const missingInEn = [...idKeys].filter((key) => !enKeys.has(key));

if (missingInId.length > 0 || missingInEn.length > 0) {
  console.error("Message key mismatch between en.json and id.json");
  if (missingInId.length > 0) {
    console.error("Missing in id:", missingInId.join(", "));
  }
  if (missingInEn.length > 0) {
    console.error("Missing in en:", missingInEn.join(", "));
  }
  process.exit(1);
}

const emptyEn = collectEmptyPaths(en);
const emptyId = collectEmptyPaths(id);

if (emptyEn.length > 0 || emptyId.length > 0) {
  console.error("Empty message values are not allowed");
  if (emptyEn.length > 0) console.error("en:", emptyEn.join(", "));
  if (emptyId.length > 0) console.error("id:", emptyId.join(", "));
  process.exit(1);
}

console.log("messages: en/id keys match and no empty values");