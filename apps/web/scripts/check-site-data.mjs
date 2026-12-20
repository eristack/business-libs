#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataPath = path.join(root, "src/generated/site-data.json");

/** @param {unknown} value */
function isNonEmptyArray(value) {
  return Array.isArray(value) && value.length > 0;
}

function main() {
  if (!fs.existsSync(dataPath)) {
    console.error("Missing site-data.json — run: node tooling/sync/web-data.mjs");
    process.exit(1);
  }

  const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));
  /** @type {string[]} */
  const errors = [];

  if (!isNonEmptyArray(data.packages)) {
    errors.push("packages must be a non-empty array");
  }
  if (!data.stats || typeof data.stats !== "object") {
    errors.push("stats must be an object");
  }
  if (!Array.isArray(data.mapping)) {
    errors.push("mapping must be an array");
  }
  if (!Array.isArray(data.tenets)) {
    errors.push("tenets must be an array");
  }

  if (Array.isArray(data.packages)) {
    for (const pkg of data.packages) {
      const label = pkg?.slug ?? pkg?.name ?? "?";
      for (const key of ["name", "slug", "version", "description"]) {
        if (typeof pkg?.[key] !== "string" || !pkg[key].trim()) {
          errors.push(`package ${label}: missing or empty ${key}`);
        }
      }
      if (!Array.isArray(pkg?.docPages)) {
        errors.push(`package ${label}: docPages must be an array`);
        continue;
      }
      for (const page of pkg.docPages) {
        if (typeof page?.slug !== "string" || !page.slug.trim()) {
          errors.push(`package ${label}: doc page missing slug`);
        }
        if (typeof page?.title !== "string" || !page.title.trim()) {
          errors.push(`package ${label}: doc page ${page?.slug ?? "?"} missing title`);
        }
      }

      if (!Array.isArray(pkg?.nav)) {
        errors.push(`package ${label}: nav must be an array`);
        continue;
      }

      const docSlugs = new Set(
        pkg.docPages.map((page) => page?.slug).filter((slug) => typeof slug === "string"),
      );
      /** @type {Map<string, number>} */
      const navSlugCounts = new Map();

      for (const group of pkg.nav) {
        if (typeof group?.label !== "string" || !group.label.trim()) {
          errors.push(`package ${label}: nav group missing label`);
        }
        if (group?.folder !== null && typeof group?.folder !== "string") {
          errors.push(`package ${label}: nav group folder must be string or null`);
        }
        if (!Array.isArray(group?.pages)) {
          errors.push(`package ${label}: nav group pages must be an array`);
          continue;
        }
        for (const slug of group.pages) {
          if (typeof slug !== "string" || !slug.trim()) {
            errors.push(`package ${label}: nav entry missing slug`);
            continue;
          }
          if (!docSlugs.has(slug)) {
            errors.push(`package ${label}: nav slug not in docPages: ${slug}`);
          }
          navSlugCounts.set(slug, (navSlugCounts.get(slug) ?? 0) + 1);
        }
      }

      for (const slug of docSlugs) {
        const count = navSlugCounts.get(slug) ?? 0;
        if (count !== 1) {
          errors.push(`package ${label}: doc page ${slug} must appear exactly once in nav (found ${count})`);
        }
      }
    }
  }

  if (errors.length > 0) {
    for (const err of errors) console.error(err);
    process.exit(1);
  }

  console.log(`OK — site-data.json (${data.packages.length} packages)`);
}

main();