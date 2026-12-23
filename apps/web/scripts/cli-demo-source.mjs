// What the demo app in public/cli-demo is built from, and a hash of it.
import { createHash } from "node:crypto";

/** The answers behind the demo: the React app with the backend in the browser. */
export const DEMO = { buildOrder: "backseat-first" };

/** package.json files change with every release, the screens do not. */
export function demoHash(files) {
  const hash = createHash("sha256");
  for (const file of Object.keys(files).sort()) {
    if (!/^(apps\/web|packages\/(domain|contracts)|locales)\//.test(file)) continue;
    if (/(\.test\.ts|package\.json)$/.test(file)) continue;
    hash.update(`${file}\n${files[file]}\n`);
  }
  return hash.digest("hex");
}
