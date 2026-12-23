// One app: the files the CLI writes for these answers, and what is in them.
import {
  buildLayer,
  composeWithOrigins,
  type FileOrigin,
  type FileTree,
  type Layer,
  type LayerSource,
  type VersionCatalog,
} from "@eristack/cli";
import { answersOf, resolvePicks, type CliRules, type Picks, type ResolveOk } from "./picks.ts";
import { parseRoutes, type Route } from "./routes.ts";
import { INIT_SQL, parseTables, type Table } from "./tables.ts";

/** Templates and versions, served by /cli-source.json. */
export type CliSource = { catalog: VersionCatalog; layers: Record<string, LayerSource> };

export type App = {
  picks: Picks;
  /** The content of answers.json. */
  answers: string;
  result: ResolveOk;
  layers: Layer[];
  files: FileTree;
  origins: Record<string, FileOrigin>;
  tables: Table[];
  routes: Route[];
  packages: AppPackage[];
};

export type AppPackage = { name: string; version: string; usedBy: string[] };

/** Every dependency in the app's package.json files, without its own workspace packages. */
function packagesOf(files: FileTree): AppPackage[] {
  const found = new Map<string, AppPackage>();
  for (const [file, text] of Object.entries(files)) {
    if (!file.endsWith("package.json")) continue;
    const manifest = JSON.parse(text) as Record<string, Record<string, string> | undefined>;
    for (const [name, version] of Object.entries({ ...manifest.devDependencies, ...manifest.dependencies })) {
      if (version.startsWith("workspace:")) continue;
      const entry = found.get(name) ?? { name, usedBy: [], version };
      entry.usedBy.push(file.replace(/\/?package\.json$/, "") || ".");
      found.set(name, entry);
    }
  }
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
}

function composeFor(rules: CliRules, source: CliSource, picks: Picks) {
  const resolved = resolvePicks(rules, picks);
  if (!resolved.ok) throw new Error(resolved.reason);
  const { answers, result } = resolved;
  const layers = result.layers
    .filter((id) => source.layers[id])
    .map((id) => buildLayer(source.layers[id]!, answers, source.catalog));
  return { layers, result, ...composeWithOrigins({ blueprint: result.blueprint, layers }) };
}

export function buildApp(rules: CliRules, source: CliSource, picks: Picks): App {
  const composed = composeFor(rules, source, picks);
  // Prisma apps get the same tables, but ship them as Prisma models instead of SQL.
  const sql = composed.files[INIT_SQL]
    ? composed
    : composeFor(rules, source, { ...picks, orm: "drizzle", sibling: "none" });
  return {
    ...composed,
    answers: `${JSON.stringify(answersOf(picks), null, 2)}\n`,
    packages: packagesOf(composed.files),
    picks,
    routes: parseRoutes(composed.files, composed.origins),
    tables: parseTables(sql.files[INIT_SQL]!, sql.origins[INIT_SQL]!),
  };
}

/** What changed between two apps, by name. */
export type Change = { added: string[]; removed: string[]; changed: string[] };

function compare(before: string[], after: string[], isChanged: (name: string) => boolean): Change {
  const old = new Set(before);
  const now = new Set(after);
  return {
    added: after.filter((name) => !old.has(name)),
    changed: after.filter((name) => old.has(name) && isChanged(name)),
    removed: before.filter((name) => !now.has(name)),
  };
}

export type AppChange = { files: Change; tables: Change; routes: Change };

export function compareApps(before: App, after: App): AppChange {
  const names = (app: App) => app.tables.map((table) => table.name);
  const ids = (app: App) => app.routes.map((route) => route.id);
  const guards = (app: App, id: string) =>
    JSON.stringify(app.routes.find((route) => route.id === id)?.guards);
  const columns = (app: App, name: string) =>
    app.tables.find((table) => table.name === name)?.columns.length;
  return {
    files: compare(
      Object.keys(before.files),
      Object.keys(after.files),
      (file) => before.files[file] !== after.files[file],
    ),
    routes: compare(ids(before), ids(after), (id) => guards(before, id) !== guards(after, id)),
    tables: compare(names(before), names(after), (name) => columns(before, name) !== columns(after, name)),
  };
}
