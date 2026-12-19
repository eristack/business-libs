#!/usr/bin/env node
/**
 * Rewrite old @eristack package specifiers to new group subpaths from mapping.yaml.
 *   node tooling/reorg/codemod.mjs --mapping planning/reorg/mapping.yaml --group messaging [--write] <paths...>
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");

const TEXT_EXTENSIONS = new Set([".ts", ".tsx", ".mts", ".json", ".md", ".mdx", ".yaml"]);

const SKIP_DIR_NAMES = new Set(["node_modules", "dist", "archive", "planning"]);
const SKIP_FILE_NAMES = new Set(["CHANGELOG.md", "pnpm-lock.yaml"]);

function parseArgs(argv) {
  const args = { mapping: null, group: null, write: false, paths: [] };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--write") args.write = true;
    else if (a === "--mapping") args.mapping = argv[++i];
    else if (a === "--group") args.group = argv[++i];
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

const SPECIFIER_RE =
  /(`@eristack\/[^`]+`|"@eristack\/[^"]+"|'@eristack\/[^']+')/g;

function rewriteLine(line, pairs) {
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

function shouldSkipDir(name) {
  return SKIP_DIR_NAMES.has(name);
}

function shouldProcessFile(filePath) {
  const base = path.basename(filePath);
  if (SKIP_FILE_NAMES.has(base)) return false;
  const ext = path.extname(filePath);
  return TEXT_EXTENSIONS.has(ext);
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
  const targets = [];
  for (const p of paths) {
    const abs = path.isAbsolute(p) ? p : path.resolve(cwd, p);
    if (!fs.existsSync(abs)) {
      console.error(`codemod: path does not exist: ${p}`);
      process.exit(1);
    }
    targets.push(...walkFiles(abs));
  }
  return targets;
}

const args = parseArgs(process.argv);
if (!args.mapping || !args.group || args.paths.length === 0) {
  console.error(
    "Usage: node tooling/reorg/codemod.mjs --mapping <file> --group <name> [--write] <paths...>",
  );
  process.exit(1);
}

const mappingPath = path.isAbsolute(args.mapping)
  ? args.mapping
  : path.resolve(repoRoot, args.mapping);
const pairs = replacementsForGroup(parseMapping(mappingPath), args.group);
if (pairs.length === 0) {
  console.error(`codemod: no mapping rows for group ${args.group}`);
  process.exit(1);
}

const files = collectTargets(args.paths, repoRoot);
let fileCount = 0;
let editCount = 0;

for (const file of files.sort()) {
  const original = fs.readFileSync(file, "utf8");
  const lines = original.split("\n");
  const nextLines = [];
  let fileChanged = false;
  for (let i = 0; i < lines.length; i++) {
    const { text, changed, edits } = rewriteLine(lines[i], pairs);
    nextLines.push(text);
    if (changed) {
      fileChanged = true;
      const rel = path.relative(repoRoot, file);
      for (const e of edits) {
        console.log(`${rel}:${i + 1} ${e.old} -> ${e.neu}`);
        editCount++;
      }
    }
  }
  if (fileChanged) {
    fileCount++;
    if (args.write) {
      fs.writeFileSync(file, nextLines.join("\n") + (original.endsWith("\n") ? "\n" : ""));
    }
  }
}

console.error(
  `codemod: ${editCount} replacement(s) in ${fileCount} file(s)${args.write ? " (written)" : " (dry run)"}`,
);