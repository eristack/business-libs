import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(fs.readFileSync(path.join(root, "src/generated/site-data.json"), "utf8"));
const src = fs.readFileSync(path.join(root, "src/lib/labels.ts"), "utf8");
const block = (name) => {
  const m = src.match(new RegExp(`export const ${name}[^=]*= \\{([\\s\\S]*?)\\n\\};`));
  const keys = new Set();
  for (const line of m[1].split("\n")) {
    const k = line.match(/^\s*"?([\w-]+)"?:/);
    if (k) keys.add(k[1]);
  }
  return keys;
};
const pkgs = block("PACKAGE_TITLES");
const layers = block("LAYER_LABELS");
const folders = block("FOLDER_LABELS");
const missing = [];
for (const p of data.packages) {
  if (!pkgs.has(p.slug)) missing.push(`package ${p.slug}`);
  const g = p.directory.match(/packages\/groups\/([^/]+)/);
  const layer = g ? g[1] : p.category;
  if (!layers.has(layer)) missing.push(`layer ${layer}`);
  for (const n of p.nav) if (n.folder && !folders.has(n.folder)) missing.push(`folder ${n.folder} (${p.slug})`);
}
if (missing.length) {
  console.error("Missing labels in src/lib/labels.ts:\n  " + [...new Set(missing)].join("\n  "));
  process.exit(1);
}
console.log("labels: every package, layer and docs folder has a hand-written label");
