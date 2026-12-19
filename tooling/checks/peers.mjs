#!/usr/bin/env node
/**
 * Peer lint for publishable @eristack/* packages (planning/reorg W12 §4, rules a–d).
 *
 *  (a) every bare import in src/ is a dependency, a peerDependency, or the package itself
 *  (b) a peer used by a proper non-empty subset of export subpaths must be optional
 *  (c) the group graph (from planning/reorg/mapping.yaml) is acyclic
 *  (d) a react peer must be optional
 *
 * Violations are ratcheted against tooling/checks/peers-baseline.json:
 *   new violation not in baseline -> fail; baseline key that no longer occurs -> fail (stale).
 *   node tooling/checks/peers.mjs --write-baseline   regenerates the baseline.
 *   PEERS_BASELINE=/path/to.json                     overrides the baseline file (testing).
 */
import fs from "node:fs";
import path from "node:path";
import { builtinModules } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const packagesDir = path.join(repoRoot, "packages");
const mappingPath = path.join(repoRoot, "planning/reorg/mapping.yaml");
const baselinePath = process.env.PEERS_BASELINE
  ? path.resolve(process.env.PEERS_BASELINE)
  : path.join(__dirname, "peers-baseline.json");
const writeBaseline = process.argv.includes("--write-baseline");

const BUILTINS = new Set(builtinModules.map((m) => m.replace(/^node:/, "")));

function listPublishablePackages() {
  const found = [];
  for (const category of fs.readdirSync(packagesDir, { withFileTypes: true })) {
    if (!category.isDirectory()) continue;
    const categoryDir = path.join(packagesDir, category.name);
    for (const slug of fs.readdirSync(categoryDir, { withFileTypes: true })) {
      if (!slug.isDirectory()) continue;
      const pkgDir = path.join(categoryDir, slug.name);
      const pkgJsonPath = path.join(pkgDir, "package.json");
      if (!fs.existsSync(pkgJsonPath)) continue;
      const pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, "utf8"));
      if (pkgJson.private) continue;
      if (!String(pkgJson.name ?? "").startsWith("@eristack/")) continue;
      found.push({ name: pkgJson.name, pkgDir, pkgJson });
    }
  }
  return found.sort((a, b) => a.name.localeCompare(b.name));
}

// ---------- source scanning ----------

const TEST_FILE = /\.(test|spec)\.[cm]?[jt]sx?$/;
const SRC_FILE = /\.(ts|tsx|mts|cts)$/;

function listSourceFiles(dir) {
  const files = [];
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "__tests__" || entry.name === "tests") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...listSourceFiles(full));
    else if (SRC_FILE.test(entry.name) && !TEST_FILE.test(entry.name) && !entry.name.endsWith(".d.ts")) files.push(full);
  }
  return files;
}

// import/export ... from "x" | import "x" | import("x") | require("x")
const IMPORT_RE =
  /\b(?:import|export)\b[^;"'`]*?\bfrom\s*["']([^"']+)["']|\bimport\s*\(?\s*["']([^"']+)["']|\brequire\s*\(\s*["']([^"']+)["']/g;

function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

function specifiersOf(file) {
  const text = stripComments(fs.readFileSync(file, "utf8"));
  const out = [];
  for (const m of text.matchAll(IMPORT_RE)) out.push(m[1] ?? m[2] ?? m[3]);
  return out;
}

/** bare specifier -> package name, or null for relative/builtin/absolute. */
function packageNameOf(spec) {
  if (spec.startsWith(".") || spec.startsWith("/") || spec.startsWith("#")) return null;
  if (spec.startsWith("node:")) return null;
  const parts = spec.split("/");
  const name = spec.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
  if (BUILTINS.has(name)) return null;
  return name;
}

function resolveRelative(fromFile, spec) {
  const base = path.resolve(path.dirname(fromFile), spec);
  const stripped = base.replace(/\.(m?js|cjs|jsx)$/, "");
  const candidates = [base];
  for (const b of [base, stripped]) {
    for (const ext of [".ts", ".tsx", ".mts", ".cts"]) candidates.push(b + ext);
    for (const ext of [".ts", ".tsx"]) candidates.push(path.join(b, `index${ext}`));
  }
  for (const c of candidates) {
    if (SRC_FILE.test(c) && fs.existsSync(c) && fs.statSync(c).isFile()) return c;
  }
  return null;
}

function tsupEntryFor(pkgDir, subpath) {
  for (const name of ["tsup.config.ts", "tsup.config.mts", "tsup.config.js", "tsup.config.mjs"]) {
    const p = path.join(pkgDir, name);
    if (!fs.existsSync(p)) continue;
    const raw = fs.readFileSync(p, "utf8");
    const arr = raw.match(/entry:\s*\[([\s\S]*?)\]/);
    if (arr) {
      for (const m of arr[1].matchAll(/["']([^"']+)["']/g)) {
        const entry = m[1];
        let sub;
        if (entry === "src/index.ts") sub = ".";
        else {
          let s = entry.replace(/^src\//, "").replace(/\.(tsx?|mts|cts)$/, "");
          if (s.endsWith("/index")) s = s.slice(0, -"/index".length);
          sub = `./${s}`;
        }
        if (sub === subpath) {
          const abs = path.join(pkgDir, entry);
          if (fs.existsSync(abs)) return abs;
        }
      }
    }
    const obj = raw.match(/entry:\s*\{([\s\S]*?)\}/);
    if (obj) {
      for (const m of obj[1].matchAll(/["']?([^"'\s:,]+)["']?\s*:\s*["']([^"']+)["']/g)) {
        const key = m[1] === "index" ? "." : `./${m[1]}`;
        if (key === subpath) {
          const abs = path.join(pkgDir, m[2]);
          if (fs.existsSync(abs)) return abs;
        }
      }
    }
  }
  return null;
}

function entrySourceFor(pkg, subpath) {
  if (subpath === ".") {
    const p = path.join(pkg.pkgDir, "src/index.ts");
    if (fs.existsSync(p)) return p;
  } else {
    const rel = subpath.slice(2);
    const p = path.join(pkg.pkgDir, "src", rel, "index.ts");
    if (fs.existsSync(p)) return p;
  }
  return tsupEntryFor(pkg.pkgDir, subpath);
}

/** bare package names reachable from an entry via relative imports. */
function crawl(entry) {
  const seen = new Set();
  const bare = new Set();
  const stack = [entry];
  while (stack.length) {
    const file = stack.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    for (const spec of specifiersOf(file)) {
      if (spec.startsWith(".")) {
        const r = resolveRelative(file, spec);
        if (r) stack.push(r);
      } else {
        const name = packageNameOf(spec);
        if (name) bare.add(name);
      }
    }
  }
  return bare;
}

// ---------- mapping groups ----------

function parseMapping() {
  const rows = [];
  let cur = null;
  for (const line of fs.readFileSync(mappingPath, "utf8").split("\n")) {
    const m = line.match(/^\s*(- )?(old|new|status|tiga_used):\s*(.*?)\s*$/);
    if (!m) continue;
    if (m[2] === "old" && m[1]) {
      cur = {};
      rows.push(cur);
    }
    if (!cur) continue;
    let v = m[3];
    if (v === "null") v = null;
    else if (/^".*"$/.test(v)) v = v.slice(1, -1);
    cur[m[2]] = v;
  }
  return rows;
}

function oldPackage(spec) {
  const parts = spec.split("/");
  return parts.slice(0, 2).join("/");
}

function buildGroups(rows, packageNames) {
  const groupsOf = new Map();
  for (const r of rows) {
    if (r.status !== "port" || !r.new) continue;
    const seg = r.new.replace(/^@eristack\//, "").split("/")[0];
    const pkg = oldPackage(r.old);
    // backseat survives as its own package (part B); its moved part-A subpaths do not make it part of runtime.
    if (pkg === "@eristack/backseat") continue;
    if (!groupsOf.has(pkg)) groupsOf.set(pkg, new Set());
    groupsOf.get(pkg).add(seg);
  }
  const map = new Map();
  const ambiguous = [];
  for (const name of packageNames) {
    const g = groupsOf.get(name);
    if (!g || g.size === 0) map.set(name, name.replace(/^@eristack\//, ""));
    else {
      if (g.size > 1) ambiguous.push(`${name} -> ${[...g].sort().join(", ")}`);
      map.set(name, [...g].sort()[0]);
    }
  }
  return { map, ambiguous };
}

function tarjan(nodes, edges) {
  let index = 0;
  const idx = new Map();
  const low = new Map();
  const onStack = new Set();
  const stack = [];
  const sccs = [];
  function strong(v) {
    idx.set(v, index);
    low.set(v, index);
    index++;
    stack.push(v);
    onStack.add(v);
    for (const w of edges.get(v) ?? []) {
      if (!idx.has(w)) {
        strong(w);
        low.set(v, Math.min(low.get(v), low.get(w)));
      } else if (onStack.has(w)) low.set(v, Math.min(low.get(v), idx.get(w)));
    }
    if (low.get(v) === idx.get(v)) {
      const comp = [];
      let w;
      do {
        w = stack.pop();
        onStack.delete(w);
        comp.push(w);
      } while (w !== v);
      sccs.push(comp);
    }
  }
  for (const n of nodes) if (!idx.has(n)) strong(n);
  return sccs;
}

// ---------- main ----------

const packages = listPublishablePackages();
const violations = new Map(); // key -> message
const notes = [];
function violate(rule, pkg, detail, message) {
  violations.set(`${rule}|${pkg}|${detail}`, message);
}

for (const pkg of packages) {
  const deps = pkg.pkgJson.dependencies ?? {};
  const peers = pkg.pkgJson.peerDependencies ?? {};
  const meta = pkg.pkgJson.peerDependenciesMeta ?? {};

  // (a)
  const used = new Map(); // spec -> first file
  for (const file of listSourceFiles(path.join(pkg.pkgDir, "src"))) {
    for (const spec of specifiersOf(file)) {
      const name = packageNameOf(spec);
      if (!name || name === pkg.name) continue;
      if (!used.has(name)) used.set(name, path.relative(repoRoot, file));
    }
  }
  for (const [name, file] of used) {
    if (name in deps || name in peers) continue;
    violate("a", pkg.name, name, `${pkg.name}: imports ${name} (${file}) but it is neither dependency nor peer`);
  }

  // (b)
  const subpaths = Object.keys(pkg.pkgJson.exports ?? {}).filter(
    (k) => k !== "./package.json" && !/\.(css|json)$/.test(k),
  );
  const usedBy = new Map(); // peer -> Set<subpath>
  const resolved = [];
  for (const sub of subpaths) {
    const entry = entrySourceFor(pkg, sub);
    if (!entry) {
      notes.push(`${pkg.name} ${sub}: entry source not resolvable, skipped for rule (b)`);
      continue;
    }
    resolved.push(sub);
    for (const name of crawl(entry)) {
      if (!(name in peers)) continue;
      if (!usedBy.has(name)) usedBy.set(name, new Set());
      usedBy.get(name).add(sub);
    }
  }
  for (const [peer, subs] of usedBy) {
    if (subs.size < resolved.length && meta[peer]?.optional !== true) {
      violate(
        "b",
        pkg.name,
        peer,
        `${pkg.name}: peer ${peer} used only on ${[...subs].sort().join(", ")} but not optional`,
      );
    }
  }

  // (d)
  if ("react" in peers && meta.react?.optional !== true) {
    violate("d", pkg.name, "react", `${pkg.name}: react peer must be optional (peerDependenciesMeta.react.optional)`);
  }
}

// (c)
{
  const rows = parseMapping();
  const names = packages.map((p) => p.name);
  const { map: groupOf, ambiguous } = buildGroups(rows, names);
  for (const a of ambiguous) notes.push(`package maps to several port groups (first used): ${a}`);
  const edges = new Map();
  const example = new Map();
  for (const pkg of packages) {
    const from = groupOf.get(pkg.name);
    for (const peer of Object.keys(pkg.pkgJson.peerDependencies ?? {})) {
      const to = groupOf.get(peer);
      if (!to || to === from) continue;
      if (!edges.has(from)) edges.set(from, new Set());
      edges.get(from).add(to);
      example.set(`${from}>${to}`, `${pkg.name} -> ${peer}`);
    }
    for (const dep of Object.keys(pkg.pkgJson.dependencies ?? {})) {
      const to = groupOf.get(dep);
      if (!to || to === from) continue;
      if (!edges.has(from)) edges.set(from, new Set());
      edges.get(from).add(to);
      example.set(`${from}>${to}`, `${pkg.name} -> ${dep}`);
    }
  }
  const nodes = [...new Set(groupOf.values())].sort();
  for (const scc of tarjan(nodes, edges)) {
    if (scc.length < 2) continue;
    const sorted = [...scc].sort();
    const ex = [];
    for (const a of sorted) for (const b of sorted) if (example.has(`${a}>${b}`)) ex.push(example.get(`${a}>${b}`));
    violate("c", "groups", sorted.join(","), `group peer cycle: ${sorted.join(" <-> ")} (e.g. ${ex.join("; ")})`);
  }
}

const current = [...violations.keys()].sort();

if (writeBaseline) {
  fs.writeFileSync(baselinePath, `${JSON.stringify(current, null, 2)}\n`);
  const counts = { a: 0, b: 0, c: 0, d: 0 };
  for (const k of current) counts[k[0]]++;
  console.log(`peers: wrote ${current.length} baseline keys to ${path.relative(repoRoot, baselinePath)} (a ${counts.a}, b ${counts.b}, c ${counts.c}, d ${counts.d})`);
  for (const n of notes) console.log(`  note: ${n}`);
  process.exit(0);
}

let baseline = [];
if (fs.existsSync(baselinePath)) baseline = JSON.parse(fs.readFileSync(baselinePath, "utf8"));
const baseSet = new Set(baseline);
const curSet = new Set(current);
const fresh = current.filter((k) => !baseSet.has(k));
const stale = baseline.filter((k) => !curSet.has(k));

if (fresh.length || stale.length) {
  console.error("peers: FAILED\n");
  for (const k of fresh) console.error(`  - new violation: ${violations.get(k)}\n      key: ${k}`);
  for (const k of stale) console.error(`  - stale: remove it from the baseline: ${k}`);
  console.error("\nFix the violation, or (only for a deliberate ratchet change) run: node tooling/checks/peers.mjs --write-baseline");
  process.exit(1);
}

for (const n of notes) console.log(`  note: ${n}`);
console.log(`peers: OK — ${packages.length} packages, ${current.length} baselined violations`);
