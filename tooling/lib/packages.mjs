import fs from "node:fs";
import path from "node:path";

/**
 * Publishable `@eristack/*` packages under packages/<category>/<slug>.
 * @param {string} repoRoot
 * @param {{ excludeName?: string, hasDocs?: boolean, hasSkills?: boolean, hasTicket?: boolean }} [options]
 */
export function listEristackPackages(repoRoot, options = {}) {
  const packagesDir = path.join(repoRoot, "packages");
  const found = [];
  if (!fs.existsSync(packagesDir)) return found;

  for (const category of fs.readdirSync(packagesDir, { withFileTypes: true })) {
    if (!category.isDirectory()) continue;
    const categoryDir = path.join(packagesDir, category.name);
    for (const entry of fs.readdirSync(categoryDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const dir = path.join(categoryDir, entry.name);
      const pkgJsonPath = path.join(dir, "package.json");
      if (!fs.existsSync(pkgJsonPath)) continue;

      const pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, "utf8"));
      const name = String(pkgJson.name ?? "");
      if (!name.startsWith("@eristack/")) continue;
      if (options.excludeName === name) continue;

      const hasDocs = fs.existsSync(path.join(dir, "docs"));
      const hasSkills = fs.existsSync(path.join(dir, "skills"));
      const hasTicket = fs.existsSync(path.join(dir, "ticket.yaml"));
      if (options.hasDocs && !hasDocs) continue;
      if (options.hasSkills && !hasSkills) continue;
      if (options.hasTicket && !hasTicket) continue;

      found.push({
        name,
        dir,
        relDir: path.relative(repoRoot, dir),
        category: category.name,
        slug: entry.name,
        version: typeof pkgJson.version === "string" ? pkgJson.version : undefined,
        description: typeof pkgJson.description === "string" ? pkgJson.description : undefined,
        hasDocs,
        hasSkills,
        hasTicket,
      });
    }
  }

  return found.sort((a, b) => a.name.localeCompare(b.name));
}
