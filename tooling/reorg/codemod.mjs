#!/usr/bin/env node
/**
 * Rewrite old @eristack package specifiers from mapping.yaml.
 *   node tooling/reorg/codemod.mjs --mapping planning/reorg/mapping.yaml --group messaging [--write] <paths...>
 *   node tooling/reorg/codemod.mjs --mapping planning/reorg/mapping.yaml --all [--write] <paths...>
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");

const TEXT_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".mts",
  ".cts",
  ".js",
  ".mjs",
  ".cjs",
  ".jsx",
  ".json",
  ".md",
  ".mdx",
  ".yaml",
  ".yml",
]);

const SKIP_DIR_NAMES = new Set(["node_modules", "dist", ".git"]);
const SKIP_FILE_NAMES = new Set([
  "CHANGELOG.md",
  "pnpm-lock.yaml",
  "package-lock.json",
  "yarn.lock",
  "bun.lockb",
]);

const PLAIN_SPECIFIER = /^@eristack\/[\w./-]+$/;
const VALID_SPECIFIER = /^@eristack\/[\w-]+(?:\/[\w./-]+)*$/;

const BACKSEAT_A = new Set([
  "BackseatCollectionFilter",
  "BackseatCollectionOptions",
  "BackseatConflictError",
  "BackseatDocument",
  "BackseatError",
  "BackseatErrorBody",
  "BackseatErrorCodes",
  "BackseatNotFoundError",
  "BackseatSnapshot",
  "BackseatStore",
  "BackseatValidationError",
  "BackseatVersionConflictError",
  "CollectionDocumentStore",
  "DocumentStore",
  "DocumentTransactionalStore",
  "JsonErrorBody",
  "JsonErrorInput",
  "TransactionalStore",
  "applyCollectionFilter",
  "asCollectionDocumentStore",
  "jsonError",
  "parseListFilter",
  "toBackseatErrorResponse",
  "versionConflict",
]);

function parseArgs(argv) {
  const args = { mapping: null, group: null, all: false, write: false, paths: [] };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--write") args.write = true;
    else if (a === "--mapping") args.mapping = argv[++i];
    else if (a === "--group") args.group = argv[++i];
    else if (a === "--all") args.all = true;
    else args.paths.push(a);
  }
  return args;
}

function parseMapping(file) {
  const rows = [];
  let cur = null;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const m = line.match(/^\s*(- )?(old|new|status):\s*(.*?)\s*$/);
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

/** @param {string} group e.g. messaging -> new prefix @eristack/messaging */
function replacementsForGroup(rows, group) {
  const prefix = `@eristack/${group}`;
  const pairs = [];
  const groupMembers = new Set();
  for (const r of rows) {
    if (r.status === "port" && r.new?.startsWith(`${prefix}/`)) {
      groupMembers.add(r.new.slice(prefix.length + 1).split("/")[0]);
    }
  }
  for (const r of rows) {
    if (r.status === "dropped" || !r.old || !r.new) continue;
    if (
      (r.status === "port" || r.status === "backseat-adapter") &&
      (r.new.startsWith(`${prefix}/`) || r.new === prefix)
    ) {
      pairs.push({ old: r.old, neu: r.new });
      continue;
    }
    if (r.status === "backseat-adapter" && r.old.startsWith("@eristack/")) {
      const member = r.old.split("/")[1];
      if (groupMembers.has(member)) {
        pairs.push({
          old: r.old,
          neu: `${prefix}/${r.old.slice("@eristack/".length)}`,
        });
      }
    }
  }
  pairs.sort((a, b) => b.old.length - a.old.length);
  return pairs;
}

function replacementsForAll(rows) {
  const pairs = [];
  for (const r of rows) {
    if (r.status === "dropped" || r.status !== "port") continue;
    if (!r.old || !r.new || r.old === r.new) continue;
    if (!PLAIN_SPECIFIER.test(r.new)) continue;
    pairs.push({ old: r.old, neu: r.new });
  }
  pairs.sort((a, b) => b.old.length - a.old.length);
  return pairs;
}

function packageRootFromNew(neu) {
  const rest = neu.slice("@eristack/".length);
  const slash = rest.indexOf("/");
  if (slash === -1) return neu;
  return `@eristack/${rest.slice(0, slash)}`;
}

function eristackPackageName(spec) {
  const rest = spec.slice("@eristack/".length);
  const slash = rest.indexOf("/");
  return slash === -1 ? spec : `@eristack/${rest.slice(0, slash)}`;
}

/** @param {ReturnType<typeof parseMapping>} rows */
function buildPkgJsonMap(rows) {
  const rootRowNew = new Map();
  const countsByPkg = new Map();

  for (const r of rows) {
    if (!r.old?.startsWith("@eristack/")) continue;
    const pkg = eristackPackageName(r.old);
    if (r.old === pkg && r.new && (r.status === "port" || r.status === "unchanged")) {
      rootRowNew.set(pkg, packageRootFromNew(r.new));
    }
    if (r.status === "port" && r.new && PLAIN_SPECIFIER.test(r.new)) {
      const root = packageRootFromNew(r.new);
      if (!countsByPkg.has(pkg)) countsByPkg.set(pkg, new Map());
      const m = countsByPkg.get(pkg);
      m.set(root, (m.get(root) || 0) + 1);
    }
  }

  const map = new Map();
  for (const [pkg, counts] of countsByPkg) {
    if (rootRowNew.has(pkg)) {
      map.set(pkg, rootRowNew.get(pkg));
      continue;
    }
    let best = null;
    let bestN = -1;
    for (const [root, n] of counts) {
      if (n > bestN) {
        bestN = n;
        best = root;
      }
    }
    if (best) map.set(pkg, best);
  }
  for (const [pkg, root] of rootRowNew) {
    if (!map.has(pkg)) map.set(pkg, root);
  }
  return map;
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const SPECIFIER_RE =
  /(`@eristack\/[^`]+`|"@eristack\/[^"]+"|'@eristack\/[^']+')/g;

const ERISTACK_SPEC_IN_TEXT_RE = /(@eristack\/[\w./-]+)/g;

function rewriteLineGroup(line, pairs) {
  let out = line;
  let changed = false;
  const edits = [];
  out = out.replace(SPECIFIER_RE, (match) => {
    const quote = match[0];
    const inner = match.slice(1, -1);
    for (const { old, neu } of pairs) {
      if (inner === old) {
        const replacement = `${quote}${neu}${quote}`;
        if (replacement !== match) {
          edits.push({ old: inner, neu });
          changed = true;
          return replacement;
        }
        return match;
      }
    }
    return match;
  });
  return { text: out, changed, edits };
}

function rewriteWithPairs(text, pairs) {
  let out = text;
  let count = 0;
  for (const { old, neu } of pairs) {
    const re = new RegExp(`${escapeRegExp(old)}(?![\\w/-])`, "g");
    const before = out;
    out = out.replace(re, () => {
      count++;
      return neu;
    });
    if (out === before) continue;
  }
  return { text: out, count };
}

function isInstallLine(line) {
  if (/\b(pnpm|npm|yarn|bun)\s+(add|install|i)\b/.test(line)) return true;
  if (line.includes("--package")) return true;
  return false;
}

function parseInstallPackageToken(raw) {
  const m = raw.match(/^(@eristack\/[\w./-]+?)(?:@([\w^~>=<.*-]+))?$/);
  if (!m) return null;
  return { spec: m[1], version: m[2] };
}

function rewriteInstallLine(line, pkgJsonMap) {
  if (!isInstallLine(line)) return { text: line, count: 0 };

  const seen = new Set();
  let count = 0;
  const out = line.replace(/@eristack\/[\w./-]+(?:@[\w^~>=<.*-]+)?/g, (match) => {
    const parsed = parseInstallPackageToken(match);
    if (!parsed) return match;
    const pkg = eristackPackageName(parsed.spec);
    const mapped = pkgJsonMap.get(pkg) || pkg;
    const root = packageRootFromNew(mapped);
    const replacement = parsed.version ? `${root}@${parsed.version}` : root;
    if (seen.has(root)) {
      count++;
      return "";
    }
    seen.add(root);
    if (replacement !== match) count++;
    return replacement;
  });
  const collapsed = out.replace(/\s{2,}/g, " ").replace(/\s+\n/g, "\n");
  return { text: collapsed, count };
}

function compareSemverRanges(a, b) {
  if (a === b) return 0;
  if (a.startsWith("workspace:") && !b.startsWith("workspace:")) return 1;
  if (b.startsWith("workspace:") && !a.startsWith("workspace:")) return -1;
  if (a === "*" || a === "latest") return 1;
  if (b === "*" || b === "latest") return -1;
  const parse = (v) =>
    v
      .replace(/^[\^~>=<]+/, "")
      .split(/[.-]/)
      .map((x) => (Number.isFinite(Number(x)) ? Number(x) : 0));
  const pa = parse(a);
  const pb = parse(b);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const da = pa[i] || 0;
    const db = pb[i] || 0;
    if (da !== db) return da > db ? 1 : -1;
  }
  return a.length > b.length ? 1 : -1;
}

function pickHigherRange(a, b) {
  return compareSemverRanges(a, b) >= 0 ? a : b;
}

function sortDepObject(obj) {
  if (!obj || typeof obj !== "object") return obj;
  const sorted = {};
  for (const k of Object.keys(obj).sort()) {
    sorted[k] = obj[k];
  }
  return sorted;
}

function rewritePackageJsonContent(original, pkgJsonMap) {
  let data;
  try {
    data = JSON.parse(original);
  } catch {
    return { text: original, count: 0 };
  }

  let count = 0;
  const sections = ["dependencies", "devDependencies", "peerDependencies"];

  const remapSection = (section) => {
    if (!data[section] || typeof data[section] !== "object") return;
    const next = {};
    for (const [key, range] of Object.entries(data[section])) {
      if (!key.startsWith("@eristack/")) {
        next[key] = range;
        continue;
      }
      const pkg = eristackPackageName(key);
      if (key !== pkg) {
        next[key] = range;
        continue;
      }
      const neuKey = pkgJsonMap.get(pkg) || pkg;
      if (neuKey !== key) count++;
      if (next[neuKey]) {
        next[neuKey] = pickHigherRange(String(next[neuKey]), String(range));
      } else {
        next[neuKey] = range;
      }
    }
    data[section] = sortDepObject(next);
  };

  for (const s of sections) remapSection(s);

  if (data.peerDependenciesMeta && typeof data.peerDependenciesMeta === "object") {
    const next = {};
    for (const [key, meta] of Object.entries(data.peerDependenciesMeta)) {
      if (!key.startsWith("@eristack/")) {
        next[key] = meta;
        continue;
      }
      const pkg = eristackPackageName(key);
      const neuKey = pkgJsonMap.get(pkg) || pkg;
      if (neuKey !== key) count++;
      next[neuKey] = meta;
    }
    data.peerDependenciesMeta = sortDepObject(next);
  }

  if (data.pnpm?.overrides && typeof data.pnpm.overrides === "object") {
    const next = {};
    for (const [key, range] of Object.entries(data.pnpm.overrides)) {
      if (!key.startsWith("@eristack/")) {
        next[key] = range;
        continue;
      }
      const pkg = eristackPackageName(key);
      const neuKey = pkgJsonMap.get(pkg) || pkg;
      if (neuKey !== key) count++;
      if (next[neuKey]) {
        next[neuKey] = pickHigherRange(String(next[neuKey]), String(range));
      } else {
        next[neuKey] = range;
      }
    }
    data.pnpm.overrides = sortDepObject(next);
  }

  const hadTrailing = original.endsWith("\n");
  const text = `${JSON.stringify(data, null, 2)}${hadTrailing ? "\n" : ""}`;
  if (text === original) return { text: original, count: 0 };
  return { text, count };
}

function parseImportBindingName(item) {
  let s = item.trim();
  if (!s) return null;
  let leadingType = false;
  if (s.startsWith("type ")) {
    leadingType = true;
    s = s.slice(5).trim();
  }
  const m = s.match(/^([\w$]+)(?:\s+as\s+([\w$]+))?$/);
  if (!m) return null;
  return { raw: item.trim(), name: m[1], leadingType };
}

function formatNamedImport(indent, exportPrefix, stmtTypePrefix, items, inner, from, q) {
  const multiline = inner.includes("\n");
  if (multiline) {
    const body = items.map((it) => `${indent}  ${it.trim()}`).join(",\n");
    return `${indent}${exportPrefix}import ${stmtTypePrefix}{\n${body}\n${indent}} from ${q}${from}${q};`;
  }
  return `${indent}${exportPrefix}import ${stmtTypePrefix}{ ${items.map((x) => x.trim()).join(", ")} } from ${q}${from}${q};`;
}

function splitBackseatImports(source) {
  const re =
    /(^|\n)([ \t]*)(export\s+)?import\s+(type\s+)?\{([\s\S]*?)\}\s*from\s*(['"])@eristack\/backseat\6\s*;?/g;
  let splitStatements = 0;
  const text = source.replace(
    re,
    (full, lead, indent, exp, stmtType, inner, q) => {
      const parsed = inner
        .split(",")
        .map((x) => parseImportBindingName(x))
        .filter(Boolean);
      const aItems = [];
      const bItems = [];
      for (const it of parsed) {
        if (BACKSEAT_A.has(it.name)) aItems.push(it.raw);
        else bItems.push(it.raw);
      }
      if (aItems.length === 0) return full;
      splitStatements++;

      const stmtTypePrefix = stmtType ? "type " : "";
      const exportPrefix = exp || "";
      const nl = lead === "" ? "" : "\n";
      const parts = [];
      if (aItems.length) {
        parts.push(
          formatNamedImport(
            indent,
            exportPrefix,
            stmtTypePrefix,
            aItems,
            inner,
            "@eristack/runtime/store",
            q,
          ),
        );
      }
      if (bItems.length) {
        parts.push(
          formatNamedImport(
            indent,
            exportPrefix,
            stmtTypePrefix,
            bItems,
            inner,
            "@eristack/backseat",
            q,
          ),
        );
      }
      return `${nl}${parts.join("\n")}`;
    },
  );
  return { text, splitStatements };
}

function countBackseatRootBindings(source) {
  const re =
    /import\s+(?:type\s+)?\{([\s\S]*?)\}\s*from\s*(['"])@eristack\/backseat\2/g;
  let bindings = 0;
  for (const m of source.matchAll(re)) {
    bindings += m[1].split(",").filter((x) => x.trim()).length;
  }
  return bindings;
}

function collectSpecifiersFromText(text, { packageJson = false } = {}) {
  const found = [];
  for (const m of text.matchAll(SPECIFIER_RE)) {
    const spec = m[1].slice(1, -1);
    if (VALID_SPECIFIER.test(spec)) found.push(spec);
  }
  if (packageJson) {
    try {
      const data = JSON.parse(text);
      const sections = [
        "dependencies",
        "devDependencies",
        "peerDependencies",
        "peerDependenciesMeta",
        "pnpm",
      ];
      for (const s of sections) {
        const obj =
          s === "pnpm" ? data.pnpm?.overrides : s === "peerDependenciesMeta" ? data[s] : data[s];
        if (!obj || typeof obj !== "object") continue;
        for (const key of Object.keys(obj)) {
          if (key.startsWith("@eristack/") && VALID_SPECIFIER.test(key)) found.push(key);
        }
      }
    } catch {
      /* ignore */
    }
  }
  return found;
}

function scanReporting(text, allOldSet, opts = {}) {
  const unmapped = new Map();
  const deep = new Map();
  for (const spec of collectSpecifiersFromText(text, opts)) {
    if (/\/dist\//.test(spec)) {
      deep.set(spec, (deep.get(spec) || 0) + 1);
    }
    if (!allOldSet.has(spec)) {
      unmapped.set(spec, (unmapped.get(spec) || 0) + 1);
    }
  }
  return { unmapped, deep };
}

const ALL_MODE = process.argv.includes("--all");

function shouldSkipDir(name) {
  if (SKIP_DIR_NAMES.has(name)) return true;
  // In-repo group mode must not rewrite planning docs or the archive; --all targets external consumers.
  return !ALL_MODE && (name === "planning" || name === "archive");
}

function shouldProcessFile(filePath) {
  const base = path.basename(filePath);
  if (SKIP_FILE_NAMES.has(base)) return false;
  const ext = path.extname(filePath);
  return TEXT_EXTENSIONS.has(ext) || base === "package.json";
}

function* walkFiles(root) {
  const st = fs.statSync(root);
  if (st.isFile()) {
    if (shouldProcessFile(root)) yield root;
    return;
  }
  for (const name of fs.readdirSync(root)) {
    if (shouldSkipDir(name)) continue;
    yield* walkFiles(path.join(root, name));
  }
}

function collectTargets(paths, cwd) {
  const roots = [];
  const targets = [];
  for (const p of paths) {
    const abs = path.isAbsolute(p) ? p : path.resolve(cwd, p);
    if (!fs.existsSync(abs)) {
      console.error(`codemod: path does not exist: ${p}`);
      process.exit(1);
    }
    roots.push(abs);
    targets.push(...walkFiles(abs));
  }
  return { targets, roots };
}

function relDisplay(file, roots) {
  for (const r of roots) {
    if (file === r || file.startsWith(`${r}${path.sep}`)) {
      return path.relative(r, file);
    }
  }
  return path.relative(repoRoot, file);
}

function runGroupMode(args, mappingPath) {
  const pairs = replacementsForGroup(parseMapping(mappingPath), args.group);
  if (pairs.length === 0) {
    console.error(`codemod: no mapping rows for group ${args.group}`);
    process.exit(1);
  }

  const { targets: files, roots } = collectTargets(args.paths, repoRoot);
  let fileCount = 0;
  let editCount = 0;

  for (const file of files.sort()) {
    const original = fs.readFileSync(file, "utf8");
    const lines = original.split("\n");
    const nextLines = [];
    let fileChanged = false;
    for (let i = 0; i < lines.length; i++) {
      const { text, changed, edits } = rewriteLineGroup(lines[i], pairs);
      nextLines.push(text);
      if (changed) {
        fileChanged = true;
        const rel = relDisplay(file, roots);
        for (const e of edits) {
          console.log(`${rel}:${i + 1} ${e.old} -> ${e.neu}`);
          editCount++;
        }
      }
    }
    if (fileChanged) {
      fileCount++;
      if (args.write) {
        fs.writeFileSync(
          file,
          nextLines.join("\n") + (original.endsWith("\n") ? "\n" : ""),
        );
      }
    }
  }

  console.error(
    `codemod: ${editCount} replacement(s) in ${fileCount} file(s)${args.write ? " (written)" : " (dry run)"}`,
  );
}

function runAllMode(args, mappingPath) {
  const rows = parseMapping(mappingPath);
  const pairs = replacementsForAll(rows);
  const pkgJsonMap = buildPkgJsonMap(rows);
  const allOldSet = new Set(rows.filter((r) => r.old).map((r) => r.old));

  const { targets: files, roots } = collectTargets(args.paths, process.cwd());
  let fileCount = 0;
  let replacementCount = 0;
  let backseatSplitCount = 0;
  let backseatRootBindings = 0;
  const unmappedTotal = new Map();
  const deepTotal = new Map();

  for (const file of files.sort()) {
    const original = fs.readFileSync(file, "utf8");
    let text = original;
    let fileEdits = 0;

    backseatRootBindings += countBackseatRootBindings(original);

    const report = scanReporting(original, allOldSet, {
      packageJson: path.basename(file) === "package.json",
    });
    for (const [k, v] of report.unmapped) {
      unmappedTotal.set(k, (unmappedTotal.get(k) || 0) + v);
    }
    for (const [k, v] of report.deep) {
      deepTotal.set(k, (deepTotal.get(k) || 0) + v);
    }

    if (path.basename(file) === "package.json") {
      const { text: next, count } = rewritePackageJsonContent(text, pkgJsonMap);
      text = next;
      fileEdits += count;
    } else {
      const split = splitBackseatImports(text);
      text = split.text;
      backseatSplitCount += split.splitStatements;
      fileEdits += split.splitStatements;

      const lines = text.split("\n");
      const nextLines = [];
      for (const line of lines) {
        const inst = rewriteInstallLine(line, pkgJsonMap);
        nextLines.push(inst.text);
        fileEdits += inst.count;
      }
      text = nextLines.join("\n");

      const replaced = rewriteWithPairs(text, pairs);
      text = replaced.text;
      fileEdits += replaced.count;
    }

    if (text !== original) {
      fileCount++;
      replacementCount += fileEdits;
      const rel = relDisplay(file, roots);
      console.error(`codemod: ${rel}: ${fileEdits} change(s)`);
      if (args.write) {
        fs.writeFileSync(file, text);
      }
    }
  }

  console.error(
    `codemod summary: ${fileCount} file(s), ${replacementCount} replacement(s), ${backseatRootBindings} backseat root import binding(s) (${backseatSplitCount} mixed import split(s))${args.write ? " (written)" : " (dry run)"}`,
  );

  if (deepTotal.size) {
    console.error("codemod deep imports (not rewritten):");
    for (const [spec, n] of [...deepTotal.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      console.error(`  ${spec}: ${n}`);
    }
  }

  if (unmappedTotal.size) {
    console.error("codemod unmapped @eristack/* (not rewritten):");
    for (const [spec, n] of [...unmappedTotal.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      console.error(`  ${spec}: ${n}`);
    }
  }
}

const args = parseArgs(process.argv);
if (!args.mapping || args.paths.length === 0 || (!args.group && !args.all) || (args.group && args.all)) {
  console.error(
    "Usage: node tooling/reorg/codemod.mjs --mapping <file> (--group <name> | --all) [--write] <paths...>",
  );
  process.exit(1);
}

const mappingPath = path.isAbsolute(args.mapping)
  ? args.mapping
  : path.resolve(repoRoot, args.mapping);

if (args.all) runAllMode(args, mappingPath);
else runGroupMode(args, mappingPath);