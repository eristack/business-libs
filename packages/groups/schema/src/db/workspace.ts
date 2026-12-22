import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { CONFIG_BASENAMES } from "./config-load.js";

/** Build output, test trees and scaffold templates (they import packages that are not installed) never hold real configs. */
const SKIPPED_DIRS = new Set(["node_modules", "dist", ".git", "tests", "fixtures", "templates"]);

export function discoverSchemaConfigPaths(rootDir: string): string[] {
  const found: string[] = [];
  const packagesDir = path.join(rootDir, "packages");
  walkForConfigs(packagesDir, found);
  return found.sort();
}

function walkForConfigs(dir: string, found: string[]): void {
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return;
  }
  for (const name of entries) {
    if (SKIPPED_DIRS.has(name)) continue;
    const full = path.join(dir, name);
    let st;
    try {
      st = statSync(full);
    } catch {
      continue;
    }
    if (!st.isDirectory()) continue;
    for (const cfg of CONFIG_BASENAMES) {
      const configPath = path.join(full, cfg);
      try {
        if (statSync(configPath).isFile()) {
          found.push(configPath);
          break;
        }
      } catch {
        /* no config in this dir */
      }
    }
    walkForConfigs(full, found);
  }
}