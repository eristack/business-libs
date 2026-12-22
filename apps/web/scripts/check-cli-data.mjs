#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataPath = path.join(root, "src/generated/cli.json");
const illustrationsPath = path.join(root, "src/components/cli/cli-illustrations.tsx");

function illustrationKeys(source) {
  const keys = new Set();
  const re = /"([a-zA-Z]+:[a-zA-Z0-9-]+)":/g;
  let match;
  while ((match = re.exec(source))) keys.add(match[1]);
  return keys;
}

function menus(data) {
  return [
    ...(data.questions ?? []),
    ...(data.followUps ?? []),
    ...(data.questions ?? []).flatMap((q) => q.followUps ?? []),
  ];
}

function main() {
  if (!fs.existsSync(dataPath)) {
    console.error("Missing cli.json — run: node scripts/generate-cli-data.mjs");
    process.exit(1);
  }
  const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));
  const errors = [];

  if (!Array.isArray(data.questions) || data.questions.length === 0) {
    errors.push("questions must be a non-empty array");
  }
  if (!Array.isArray(data.standards) || data.standards.length === 0) {
    errors.push("standards must be a non-empty array");
  }
  if (!Array.isArray(data.layerOrder) || data.layerOrder.length === 0) {
    errors.push("layerOrder must be a non-empty array");
  }

  if (!fs.existsSync(illustrationsPath)) {
    errors.push("missing cli-illustrations.tsx");
  } else {
    const keys = illustrationKeys(fs.readFileSync(illustrationsPath, "utf8"));
    for (const menu of menus(data)) {
      if (!menu?.id || !Array.isArray(menu.options)) continue;
      for (const option of menu.options) {
        const key = `${menu.id}:${option.value}`;
        if (!keys.has(key)) {
          errors.push(`missing illustration for ${key}`);
        }
      }
    }
  }

  if (errors.length > 0) {
    for (const err of errors) console.error(err);
    process.exit(1);
  }
  console.log(`OK — cli.json (${data.questions.length} decisions)`);
}

main();
