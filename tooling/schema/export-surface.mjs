#!/usr/bin/env node
/**
 * Public export-surface snapshot for Drizzle subpaths in schema migration scope.
 * Run from repo root: node tooling/schema/export-surface.mjs [--write|--check]
 */
import { readFile, writeFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../..");
const OUT_PATH = path.join(REPO_ROOT, "planning/schema/export-surface.json");

/** @type {Array<{ subpath: string; distDir: string }>} */
const SUBPATHS = [
  {
    subpath: "@eristack/runtime/epoch/drizzle",
    distDir: "packages/groups/runtime/dist/epoch/drizzle",
  },
  {
    subpath: "@eristack/runtime/idempotency/drizzle",
    distDir: "packages/groups/runtime/dist/idempotency/drizzle",
  },
  {
    subpath: "@eristack/runtime/outbox/drizzle",
    distDir: "packages/groups/runtime/dist/outbox/drizzle",
  },
  {
    subpath: "@eristack/runtime/store/drizzle",
    distDir: "packages/groups/runtime/dist/store/drizzle",
  },
  {
    subpath: "@eristack/messaging/comms/drizzle",
    distDir: "packages/groups/messaging/dist/comms/drizzle",
  },
  {
    subpath: "@eristack/payments/payment-manager/drizzle",
    distDir: "packages/groups/payments/dist/payment-manager/drizzle",
  },
  {
    subpath: "@eristack/files/file-manager/drizzle",
    distDir: "packages/groups/files/dist/file-manager/drizzle",
  },
  {
    subpath: "@eristack/access/jwt-auth/drizzle",
    distDir: "packages/groups/access/dist/jwt-auth/drizzle",
  },
  {
    subpath: "@eristack/access/oauth/drizzle",
    distDir: "packages/groups/access/dist/oauth/drizzle",
  },
  {
    subpath: "@eristack/access/rbac/drizzle",
    distDir: "packages/groups/access/dist/rbac/drizzle",
  },
  {
    subpath: "@eristack/business/doc-number/drizzle",
    distDir: "packages/groups/business/dist/doc-number/drizzle",
  },
  {
    subpath: "@eristack/business/hash-chained-ledger/drizzle",
    distDir: "packages/groups/business/dist/hash-chained-ledger/drizzle",
  },
  {
    subpath: "@eristack/business/qups/drizzle",
    distDir: "packages/groups/business/dist/qups/drizzle",
  },
  {
    subpath: "@eristack/business/valuations/drizzle",
    distDir: "packages/groups/business/dist/valuations/drizzle",
  },
];

/**
 * @param {string} dir
 * @returns {Promise<string[]>}
 */
async function listDtsFiles(dir) {
  const abs = path.join(REPO_ROOT, dir);
  const out = [];
  async function walk(current) {
    const entries = await readdir(current, { withFileTypes: true });
    for (const e of entries) {
      const full = path.join(current, e.name);
      if (e.isDirectory()) await walk(full);
      else if (e.name.endsWith(".d.ts") && !e.name.endsWith(".d.ts.map")) out.push(full);
    }
  }
  await walk(abs);
  return out.sort();
}

/**
 * Extract parenthesized segment starting at open paren index.
 * @param {string} text
 * @param {number} openIdx
 */
function sliceBalancedParens(text, openIdx) {
  let depth = 0;
  for (let i = openIdx; i < text.length; i++) {
    const c = text[i];
    if (c === "(") depth++;
    else if (c === ")") {
      depth--;
      if (depth === 0) return text.slice(openIdx, i + 1);
    }
  }
  return text.slice(openIdx);
}

/**
 * @param {string} content
 */
function parseDtsExports(content) {
  /** @type {Record<string, { kind: string; signature?: string }>} */
  const out = {};
  const stripped = content.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");

  const fnDecl =
    /export\s+declare\s+function\s+(\w+)\s*\(/g;
  let m;
  while ((m = fnDecl.exec(stripped)) !== null) {
    const name = m[1];
    const openIdx = stripped.indexOf("(", m.index);
    const params = sliceBalancedParens(stripped, openIdx);
    const sig = `${name}${params}`;
    if (!out[name]) out[name] = { kind: "function", signature: sig };
    else if (out[name].kind === "function" && out[name].signature) {
      out[name].signature = `${out[name].signature} | ${sig}`;
    }
  }

  const typeDecl = /export\s+type\s+(\w+)\s*=/g;
  while ((m = typeDecl.exec(stripped)) !== null) {
    const name = m[1];
    if (!out[name]) out[name] = { kind: "type" };
  }

  const constDecl = /export\s+declare\s+const\s+(\w+)\b/g;
  while ((m = constDecl.exec(stripped)) !== null) {
    const name = m[1];
    if (!out[name]) out[name] = { kind: "const" };
  }

  const reExport =
    /export\s*\{([^}]+)\}\s*from\s*["'][^"']+["']/g;
  while ((m = reExport.exec(stripped)) !== null) {
    const names = m[1].split(",").map((part) => {
      const t = part.trim();
      const typeMatch = /^type\s+(\w+)$/.exec(t);
      if (typeMatch) return { name: typeMatch[1], kind: "type" };
      const asMatch = /^(\w+)\s+as\s+(\w+)$/.exec(t);
      if (asMatch) return { name: asMatch[2], kind: "const" };
      return { name: t.replace(/^type\s+/, ""), kind: "const" };
    });
    for (const { name, kind } of names) {
      if (!name || out[name]) continue;
      out[name] = { kind };
    }
  }

  return out;
}

/**
 * @param {string} distDir
 */
async function collectSubpathExports(distDir) {
  const files = await listDtsFiles(distDir);
  if (files.length === 0) throw new Error(`No .d.ts files under ${distDir}`);
  /** @type {Record<string, { kind: string; signature?: string }>} */
  const merged = {};
  for (const file of files) {
    const content = await readFile(file, "utf8");
    const partial = parseDtsExports(content);
    for (const [name, info] of Object.entries(partial)) {
      if (!merged[name]) {
        merged[name] = { ...info };
        continue;
      }
      if (info.kind === "function" && info.signature) {
        const prev = merged[name];
        if (prev.kind === "function" && prev.signature && prev.signature !== info.signature) {
          const parts = new Set([...prev.signature.split(" | "), ...info.signature.split(" | ")]);
          prev.signature = [...parts].sort().join(" | ");
        } else if (!prev.signature) {
          prev.signature = info.signature;
        }
        prev.kind = "function";
      }
    }
  }
  const sorted = Object.keys(merged).sort();
  /** @type {Record<string, { kind: string; signature?: string }>} */
  const ordered = {};
  for (const k of sorted) ordered[k] = merged[k];
  return ordered;
}

async function buildSnapshot() {
  /** @type {Record<string, Record<string, { kind: string; signature?: string }>>} */
  const subpaths = {};
  for (const { subpath, distDir } of SUBPATHS) {
    subpaths[subpath] = await collectSubpathExports(distDir);
  }
  return { subpaths };
}

/**
 * @param {Record<string, { kind: string; signature?: string }>} prev
 * @param {Record<string, { kind: string; signature?: string }>} cur
 */
function diffExports(prev, cur, subpath) {
  /** @type {string[]} */
  const errors = [];
  /** @type {string[]} */
  const additions = [];
  for (const name of Object.keys(prev)) {
    if (!(name in cur)) {
      errors.push(`${subpath}: removed export ${name}`);
      continue;
    }
    const a = prev[name];
    const b = cur[name];
    if (a.kind !== b.kind) {
      errors.push(`${subpath}: kind change for ${name}: ${a.kind} -> ${b.kind}`);
    }
    if (a.signature !== b.signature) {
      errors.push(
        `${subpath}: signature change for ${name}:\n  was: ${a.signature ?? "(none)"}\n  now: ${b.signature ?? "(none)"}`,
      );
    }
  }
  for (const name of Object.keys(cur)) {
    if (!(name in prev)) additions.push(`${subpath}: added export ${name} (${cur[name].kind})`);
  }
  return { errors, additions };
}

function parseArgs(argv) {
  const check = argv.includes("--check");
  const write = argv.includes("--write") || (!check && !argv.includes("--help"));
  if (argv.includes("--help")) {
    console.log("Usage: export-surface.mjs [--write | --check]");
    process.exit(0);
  }
  return { check, write };
}

const { check, write } = parseArgs(process.argv.slice(2));
const snapshot = await buildSnapshot();
const json = JSON.stringify(snapshot, null, 2) + "\n";

if (write) await writeFile(OUT_PATH, json, "utf8");

let failed = false;

if (check) {
  let existing;
  try {
    existing = await readFile(OUT_PATH, "utf8");
  } catch {
    console.error(`Missing ${OUT_PATH}`);
    process.exit(1);
  }
  if (existing !== json) {
    const prevSnap = JSON.parse(existing);
    for (const { subpath } of SUBPATHS) {
      const { errors, additions } = diffExports(
        prevSnap.subpaths?.[subpath] ?? {},
        snapshot.subpaths[subpath],
        subpath,
      );
      for (const e of errors) console.error(e);
      for (const a of additions) console.log(a);
      if (errors.length) failed = true;
    }
    if (!failed) {
      console.error("export-surface.json byte drift without export diff");
      failed = true;
    }
  }
}

if (check && failed) process.exit(1);

if (write) {
  console.log(`Wrote ${OUT_PATH} (${SUBPATHS.length} subpaths).`);
} else if (!failed) {
  console.log(`OK: export surface unchanged (${SUBPATHS.length} subpaths).`);
}