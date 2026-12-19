#!/usr/bin/env node
/** Fails when two recipes in ai-knowledge recipes.yaml share a trigger (recommend() would be ambiguous). */
import fs from "node:fs";
import path from "node:path";
import { parse } from "yaml";

const repoRoot = path.resolve(import.meta.dirname, "../..");
const recipesPath = path.join(repoRoot, "packages/ai/ai-knowledge/knowledge/recipes.yaml");
const { recipes = [] } = parse(fs.readFileSync(recipesPath, "utf8")) ?? {};

const byTrigger = new Map();
for (const recipe of recipes) {
  for (const trigger of recipe.triggers ?? []) {
    const key = String(trigger).trim().toLowerCase();
    byTrigger.set(key, [...(byTrigger.get(key) ?? []), recipe.id]);
  }
}

const overlaps = [...byTrigger].filter(([, ids]) => new Set(ids).size > 1);
if (overlaps.length) {
  console.error("Recipe triggers shared by more than one recipe (narrow them in recipes.yaml):");
  for (const [trigger, ids] of overlaps) console.error(`  - "${trigger}" → ${[...new Set(ids)].join(", ")}`);
  process.exit(1);
}
console.log(`OK — ${recipes.length} recipes, no shared triggers`);
