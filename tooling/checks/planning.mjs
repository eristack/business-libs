#!/usr/bin/env node
/** Validates planning/backlog.yaml: unique ids, known kind/status, detail files exist, no orphan items/. */
import fs from "node:fs";
import path from "node:path";
import { parse } from "yaml";

const root = path.resolve(import.meta.dirname, "../..");
const planningDir = path.join(root, "planning");
const itemsDir = path.join(planningDir, "items");
const KINDS = new Set(["bug", "suggestion", "package", "improvement", "chore"]);
const STATUSES = new Set(["open", "in-progress", "done"]);

const doc = parse(fs.readFileSync(path.join(planningDir, "backlog.yaml"), "utf8")) ?? {};
const items = doc.items ?? [];
const errors = [];
const ids = new Set();
const details = new Set();

for (const [i, item] of items.entries()) {
  const at = `items[${i}]${item?.id ? ` (${item.id})` : ""}`;
  if (!item?.id || !/^[a-z0-9][a-z0-9-]*$/.test(item.id)) errors.push(`${at}: id must be kebab-case`);
  if (ids.has(item.id)) errors.push(`${at}: duplicate id`);
  ids.add(item.id);
  if (!KINDS.has(item.kind)) errors.push(`${at}: kind must be one of ${[...KINDS].join(", ")}`);
  if (!STATUSES.has(item.status)) errors.push(`${at}: status must be one of ${[...STATUSES].join(", ")}`);
  if (!Number.isInteger(item.priority) || item.priority < 1) errors.push(`${at}: priority must be an integer ≥ 1`);
  if (!item.title) errors.push(`${at}: title is required`);
  if (item.issue != null && (!Number.isInteger(item.issue) || item.issue < 1)) {
    errors.push(`${at}: issue must be a positive integer when set`);
  }
  if (item.detail) {
    details.add(path.normalize(item.detail));
    if (!fs.existsSync(path.join(planningDir, item.detail))) errors.push(`${at}: detail ${item.detail} not found`);
  }
}

for (const name of fs.existsSync(itemsDir) ? fs.readdirSync(itemsDir) : []) {
  if (name.startsWith(".")) continue;
  if (!details.has(path.join("items", name))) errors.push(`planning/items/${name} is not referenced by any backlog item`);
}

if (errors.length) {
  console.error(errors.map((e) => `✗ ${e}`).join("\n"));
  process.exit(1);
}
console.log(`OK — planning/backlog.yaml (${items.length} items)`);
