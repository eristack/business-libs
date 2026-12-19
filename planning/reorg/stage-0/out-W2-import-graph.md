# W2 import graph
2026-12-19 06:23 UTC / commit `9cb8376`

## Method (exact commands + script)

**FACT** Source scan (excludes `*.test.*`, `*.spec.*`, `__tests__/`, `testing/`):

```bash
cd /Users/michaellam/Desktop/CVentures/business-libs
rg -n --no-heading "(from|import\\()\\s*['\"]@eristack/[^'\"]+['\"]" packages/*/*/src \
  --glob '!**/*.test.*' --glob '!**/*.spec.*' --glob '!**/__tests__/**' --glob '!**/testing/**'
```

**FACT** Test-only scan (`*.test.*`, `*.spec.*`, `__tests__/`, `testing/`):

```bash
rg -n --no-heading "(from|import\\()\\s*['\"]@eristack/[^'\"]+['\"]" packages/*/*/src \
  --glob '**/*.test.*' --glob '**/*.spec.*' --glob '**/__tests__/**' --glob '**/testing/**'
```

**FACT** Analysis: `node /tmp/w2-import-graph.js` (writes `/tmp/w2-result.json`).

**INFERENCE** The work-order `rg` snippet omits `--glob '!**/testing/**'`; without it, `rg` reports **236** lines vs **234** when `testing/` is excluded (the two extra hits are `financial-ledger` and `stock-movement` `src/testing/index.ts`).

**Acceptance check (FACT):** Total source import statements matched = **234**; sum of statement counts on deduplicated package-level edges (section A) = **234** (equal).

```javascript
#!/usr/bin/env node
/**
 * W2 import graph analyzer - throwaway script for stage-0 recon.
 */
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const REPO = "/Users/michaellam/Desktop/CVentures/business-libs";
const IMPORT_RE =
  /(?:import\s+type\b[\s\S]*?)?(?:import\s*\(|import\s+[\s\S]*?)(?:from\s+|import\s*\()\s*['"](@eristack\/[^'"]+)['"]/g;
const LINE_FROM_RE =
  /(?:from|import\s*\()\s*['"](@eristack\/[^'"]+)['"]/g;

function isTestOrTestingFile(relPath) {
  const base = path.basename(relPath);
  if (/\.(test|spec)\./.test(base)) return true;
  if (relPath.includes("/__tests__/")) return true;
  if (relPath.includes("/testing/")) return true;
  return false;
}

function discoverPackageSrcDirs() {
  const packagesRoot = path.join(REPO, "packages");
  const dirs = [];
  for (const cat of fs.readdirSync(packagesRoot)) {
    const catPath = path.join(packagesRoot, cat);
    if (!fs.statSync(catPath).isDirectory()) continue;
    for (const pkg of fs.readdirSync(catPath)) {
      const src = path.join(catPath, pkg, "src");
      if (fs.existsSync(src) && fs.statSync(src).isDirectory()) {
        dirs.push({ importerPkg: pkg, srcPath: src });
      }
    }
  }
  return dirs;
}

function walkTsFiles(dir, files = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkTsFiles(full, files);
    else if (/\.(ts|tsx|mts|cts)$/.test(ent.name)) files.push(full);
  }
  return files;
}

function parseImporterPackage(filePath) {
  // packages/<category>/<pkg>/src/...
  const rel = path.relative(REPO, filePath);
  const m = rel.match(/^packages\/[^/]+\/([^/]+)\//);
  return m ? m[1] : null;
}

function parseTarget(spec) {
  // @eristack/pkg or @eristack/pkg/subpath
  const rest = spec.slice("@eristack/".length);
  const slash = rest.indexOf("/");
  const pkg = slash === -1 ? rest : rest.slice(0, slash);
  const sub = slash === -1 ? "(root)" : rest.slice(slash + 1);
  return { pkg, subpath: sub, full: spec };
}

function classifyLine(line) {
  const trimmed = line.trim();
  const isDynamic = /import\s*\(/.test(line) && !/^import\s+[^{]/.test(trimmed);
  const isTypeOnly =
    /^import\s+type\b/.test(trimmed) ||
    /^export\s+type\b[\s\S]*\bfrom\b/.test(trimmed);
  let kind = "static";
  if (isDynamic) kind = "dynamic";
  return { kind, typeOnly: isTypeOnly };
}

function extractImports(filePath, content) {
  const lines = content.split("\n");
  const edges = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    LINE_FROM_RE.lastIndex = 0;
    let m;
    while ((m = LINE_FROM_RE.exec(line)) !== null) {
      const { kind, typeOnly } = classifyLine(line);
      edges.push({
        line: i + 1,
        spec: m[1],
        kind,
        typeOnly,
        lineText: line.trim(),
      });
    }
  }
  return edges;
}

function buildGraph(mode) {
  // mode: 'source' | 'test'
  const subpathEdges = [];
  const dirs = discoverPackageSrcDirs();
  for (const { srcPath } of dirs) {
    for (const file of walkTsFiles(srcPath)) {
      const rel = path.relative(REPO, file);
      const isTest = isTestOrTestingFile(rel);
      if (mode === "source" && isTest) continue;
      if (mode === "test" && !isTest) continue;
      const importerPkg = parseImporterPackage(file);
      if (!importerPkg) continue;
      const content = fs.readFileSync(file, "utf8");
      for (const imp of extractImports(file, content)) {
        const target = parseTarget(imp.spec);
        subpathEdges.push({
          importerPkg,
          importerFile: rel,
          line: imp.line,
          targetPkg: target.pkg,
          targetSubpath: target.subpath,
          targetSpec: imp.spec,
          kind: imp.kind,
          typeOnly: imp.typeOnly,
        });
      }
    }
  }
  return subpathEdges;
}

function packageLevelAggregate(subpathEdges) {
  const map = new Map(); // key importer->target
  for (const e of subpathEdges) {
    const key = `${e.importerPkg}\t${e.targetPkg}`;
    if (!map.has(key)) {
      map.set(key, {
        from: e.importerPkg,
        to: e.targetPkg,
        count: 0,
        static: 0,
        dynamic: 0,
        typeOnly: 0,
        examples: [],
      });
    }
    const agg = map.get(key);
    agg.count++;
    if (e.kind === "dynamic") agg.dynamic++;
    else agg.static++;
    if (e.typeOnly) agg.typeOnly++;
    if (agg.examples.length < 3) {
      agg.examples.push({
        file: e.importerFile,
        line: e.line,
        targetSpec: e.targetSpec,
        kind: e.kind,
        typeOnly: e.typeOnly,
      });
    }
  }
  return [...map.values()].sort(
    (a, b) => b.count - a.count || a.from.localeCompare(b.from) || a.to.localeCompare(b.to),
  );
}

function buildAdjacency(aggs) {
  const adj = new Map();
  const nodes = new Set();
  for (const e of aggs) {
    nodes.add(e.from);
    nodes.add(e.to);
    if (!adj.has(e.from)) adj.set(e.from, new Set());
    adj.get(e.from).add(e.to);
  }
  for (const n of nodes) if (!adj.has(n)) adj.set(n, new Set());
  return { adj, nodes };
}

function findCycles(aggs, subpathEdges) {
  const { adj, nodes } = buildAdjacency(aggs);
  const edgeExample = new Map();
  for (const e of subpathEdges) {
    const key = `${e.importerPkg}->${e.targetPkg}`;
    if (!edgeExample.has(key)) {
      edgeExample.set(key, {
        file: e.importerFile,
        line: e.line,
        spec: e.targetSpec,
      });
    }
  }

  const cycles = [];
  const seenCycleKeys = new Set();

  function dfs(start, current, stack, visited) {
    const neighbors = [...(adj.get(current) || [])].sort();
    for (const next of neighbors) {
      if (next === start && stack.length >= 1) {
        const cycle = [...stack, start];
        const key = cycle.join("->");
        const rotMin = rotateMin(cycle);
        const normKey = rotMin.join("->");
        if (!seenCycleKeys.has(normKey)) {
          seenCycleKeys.add(normKey);
          cycles.push(rotMin);
        }
        continue;
      }
      if (visited.has(next)) continue;
      visited.add(next);
      stack.push(next);
      dfs(start, next, stack, visited);
      stack.pop();
      visited.delete(next);
    }
  }

  for (const start of [...nodes].sort()) {
    dfs(start, start, [], new Set());
  }

  // Also use Johnson-style for completeness - simple approach above may miss some
  // Use Tarjan SCC for all cycles >= 2
  const sccCycles = findSccCycles(adj, nodes);
  const allCycles = [];
  const seen = new Set();
  for (const c of [...cycles, ...sccCycles]) {
    const norm = rotateMin(c).join("->");
    if (!seen.has(norm)) {
      seen.add(norm);
      allCycles.push(rotateMin(c));
    }
  }

  return allCycles.map((cycle) => ({
    cycle,
    edges: cycle.slice(0, -1).map((from, i) => {
      const to = cycle[i + 1];
      const ex = edgeExample.get(`${from}->${to}`);
      return { from, to, example: ex };
    }),
  }));
}

function rotateMin(arr) {
  const closed = arr[arr.length - 1] === arr[0] ? arr : [...arr, arr[0]];
  const body = closed.slice(0, -1);
  let best = body;
  for (let i = 1; i < body.length; i++) {
    const rot = [...body.slice(i), ...body.slice(0, i)];
    if (rot.join(",") < best.join(",")) best = rot;
  }
  return [...best, best[0]];
}

function findSccCycles(adj, nodes) {
  // Tarjan SCC
  let index = 0;
  const stack = [];
  const onStack = new Set();
  const indices = new Map();
  const low = new Map();
  const sccs = [];

  function strongConnect(v) {
    indices.set(v, index);
    low.set(v, index);
    index++;
    stack.push(v);
    onStack.add(v);
    for (const w of adj.get(v) || []) {
      if (!indices.has(w)) {
        strongConnect(w);
        low.set(v, Math.min(low.get(v), low.get(w)));
      } else if (onStack.has(w)) {
        low.set(v, Math.min(low.get(v), indices.get(w)));
      }
    }
    if (low.get(v) === indices.get(v)) {
      const scc = [];
      let w;
      do {
        w = stack.pop();
        onStack.delete(w);
        scc.push(w);
      } while (w !== v);
      if (scc.length > 1) {
        // enumerate simple cycles within SCC (small graphs)
        const sccSet = new Set(scc);
        for (const start of scc.sort()) {
          const q = [[start, [start], new Set([start])]];
          while (q.length) {
            const [cur, path, vis] = q.pop();
            for (const nxt of adj.get(cur) || []) {
              if (!sccSet.has(nxt)) continue;
              if (nxt === start && path.length >= 2) {
                sccs.push([...path, start]);
              } else if (!vis.has(nxt)) {
                const nvis = new Set(vis);
                nvis.add(nxt);
                q.push([nxt, [...path, nxt], nvis]);
              }
            }
          }
        }
      } else if (scc.length === 1) {
        const n = scc[0];
        if ((adj.get(n) || new Set()).has(n)) sccs.push([n, n]);
      }
    }
  }

  for (const v of [...nodes].sort()) {
    if (!indices.has(v)) strongConnect(v);
  }
  return sccs;
}

function hubStats(aggs) {
  const inDeg = new Map();
  const outDeg = new Map();
  for (const e of aggs) {
    outDeg.set(e.from, (outDeg.get(e.from) || 0) + e.count);
    inDeg.set(e.to, (inDeg.get(e.to) || 0) + e.count);
  }
  const topIn = [...inDeg.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 10);
  const topOut = [...outDeg.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 10);
  return { topIn, topOut, inDeg, outDeg };
}

function peerDependencyEdges() {
  const edges = [];
  const packagesRoot = path.join(REPO, "packages");
  for (const cat of fs.readdirSync(packagesRoot)) {
    const catPath = path.join(packagesRoot, cat);
    if (!fs.statSync(catPath).isDirectory()) continue;
    for (const pkg of fs.readdirSync(catPath)) {
      const pj = path.join(catPath, pkg, "package.json");
      if (!fs.existsSync(pj)) continue;
      const data = JSON.parse(fs.readFileSync(pj, "utf8"));
      const peers = data.peerDependencies || {};
      for (const dep of Object.keys(peers)) {
        if (!dep.startsWith("@eristack/")) continue;
        const target = dep.slice("@eristack/".length);
        edges.push({
          from: pkg,
          to: target,
          spec: dep,
          file: path.relative(REPO, pj),
        });
      }
    }
  }
  const map = new Map();
  for (const e of edges) {
    const key = `${e.from}\t${e.to}`;
    map.set(key, e);
  }
  return [...map.values()].sort(
    (a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to),
  );
}

function peerAggs(edges) {
  return edges.map((e) => ({
    from: e.from,
    to: e.to,
    count: 1,
    static: 1,
    dynamic: 0,
    typeOnly: 0,
    examples: [{ file: e.file, line: null, targetSpec: e.spec }],
  }));
}

// Verify rg count
let rgSourceCount = 0;
try {
  const out = execSync(
    `rg -n --no-heading "(from|import\\\\()\\\\s*['\\"]@eristack/[^'\\"]+['\\"]" packages/*/*/src --glob '!**/*.test.*' --glob '!**/*.spec.*' --glob '!**/__tests__/**'`,
    { cwd: REPO, encoding: "utf8", maxBuffer: 50 * 1024 * 1024 },
  );
  rgSourceCount = out.trim() ? out.trim().split("\n").length : 0;
} catch (e) {
  if (e.status === 1) rgSourceCount = 0;
  else throw e;
}

const sourceEdges = buildGraph("source");
const testEdges = buildGraph("test");
const sourceAggs = packageLevelAggregate(sourceEdges);
const testAggs = packageLevelAggregate(testEdges);
const sourceCycles = findCycles(sourceAggs, sourceEdges);
const testCycles = findCycles(testAggs, testEdges);
const peers = peerDependencyEdges();
const peerAggsList = peerAggs(peers);
const peerCycles = findCycles(
  peerAggsList,
  peers.map((p) => ({
    importerPkg: p.from,
    importerFile: p.file,
    line: 1,
    targetPkg: p.to,
    targetSpec: p.spec,
  })),
);

const sumSourceAggs = sourceAggs.reduce((s, a) => s + a.count, 0);
const sumTestAggs = testAggs.reduce((s, a) => s + a.count, 0);

const result = {
  rgSourceCount,
  sourceStatementCount: sourceEdges.length,
  testStatementCount: testEdges.length,
  sumSourceAggs,
  sumTestAggs,
  sourceAggs,
  testAggs,
  sourceCycles,
  testCycles,
  peers,
  peerCycles,
  hubs: hubStats(sourceAggs),
};

fs.writeFileSync("/tmp/w2-result.json", JSON.stringify(result, null, 2));
console.log(JSON.stringify({
  rgSourceCount,
  sourceStatementCount: sourceEdges.length,
  testStatementCount: testEdges.length,
  sumSourceAggs,
  sourceCycleCount: sourceCycles.length,
  testCycleCount: testCycles.length,
  peerCycleCount: peerCycles.length,
  peerEdgeCount: peers.length,
}));
```

## A. Source import edges, package level (counts, static/dynamic/type-only)

Deduplicated directed edges **importer package -> target package**. Columns count individual import/dynamic-import statements.

| from | to | count | static | dynamic | type-only |
| --- | --- | ---: | ---: | ---: | ---: |
| financial-ledger | hash-chained-ledger | 12 | 12 | 0 | 4 |
| stock-movement | hash-chained-ledger | 12 | 12 | 0 | 3 |
| doc-number | backseat | 11 | 11 | 0 | 6 |
| jwt-auth | backseat | 10 | 10 | 0 | 4 |
| doc-number | data-grid | 9 | 5 | 4 | 2 |
| jwt-auth | data-grid | 9 | 5 | 4 | 2 |
| qups | backseat | 9 | 9 | 0 | 4 |
| valuations | hash-chained-ledger | 9 | 9 | 0 | 2 |
| hash-chained-ledger | backseat | 8 | 8 | 0 | 4 |
| rbac | backseat | 8 | 8 | 0 | 4 |
| valuations | backseat | 8 | 8 | 0 | 4 |
| abac | backseat | 7 | 7 | 0 | 3 |
| epoch | backseat | 7 | 7 | 0 | 3 |
| file-manager | backseat | 7 | 7 | 0 | 3 |
| financial-ledger | backseat | 7 | 7 | 0 | 3 |
| pbac | backseat | 7 | 7 | 0 | 3 |
| qups | money | 7 | 7 | 0 | 0 |
| stock-movement | backseat | 7 | 7 | 0 | 3 |
| data-grid | backseat | 6 | 6 | 0 | 3 |
| opinion | rest | 6 | 6 | 0 | 3 |
| doc-number | entity-id | 4 | 4 | 0 | 0 |
| financial-ledger | money | 4 | 4 | 0 | 0 |
| payment-manager | backseat | 4 | 4 | 0 | 2 |
| file-manager | entity-id | 3 | 3 | 0 | 0 |
| jwt-auth | entity-id | 3 | 3 | 0 | 0 |
| payment-manager | entity-id | 3 | 3 | 0 | 0 |
| payment-manager | money | 3 | 3 | 0 | 1 |
| comms | entity-id | 2 | 2 | 0 | 0 |
| doc-transitions | pbac | 2 | 2 | 0 | 1 |
| drizzle | backseat | 2 | 2 | 0 | 1 |
| fiscal-calendar | timestamp | 2 | 2 | 0 | 2 |
| hash-chained-ledger | entity-id | 2 | 2 | 0 | 0 |
| line-grid | qups | 2 | 2 | 0 | 1 |
| opinion | pbac | 2 | 2 | 0 | 1 |
| qups | entity-id | 2 | 2 | 0 | 0 |
| rounding-policy | money | 2 | 2 | 0 | 1 |
| unlocode | iso-3166 | 2 | 2 | 0 | 1 |
| valuations | entity-id | 2 | 2 | 0 | 0 |
| valuations | money | 2 | 2 | 0 | 0 |
| backseat | entity-id | 1 | 1 | 0 | 0 |
| backseat | epoch | 1 | 0 | 1 | 0 |
| backseat | jwt-auth | 1 | 0 | 1 | 0 |
| backseat | pbac | 1 | 0 | 1 | 0 |
| backseat | qups | 1 | 0 | 1 | 0 |
| currency-pair | money | 1 | 1 | 0 | 0 |
| data-grid | money | 1 | 1 | 0 | 0 |
| data-grid | timestamp | 1 | 1 | 0 | 0 |
| doc-number | rest | 1 | 1 | 0 | 0 |
| doc-number | timestamp | 1 | 1 | 0 | 0 |
| drizzle | doc-number | 1 | 1 | 0 | 0 |
| drizzle | entity-id | 1 | 1 | 0 | 0 |
| drizzle | epoch | 1 | 1 | 0 | 0 |
| drizzle | jwt-auth | 1 | 1 | 0 | 0 |
| drizzle | rbac | 1 | 1 | 0 | 0 |
| file-manager | file-manager | 1 | 1 | 0 | 0 |
| form-ui | money | 1 | 1 | 0 | 0 |
| outbox | entity-id | 1 | 1 | 0 | 0 |
| payment-manager | payment-manager | 1 | 1 | 0 | 0 |
| tax | money | 1 | 1 | 0 | 0 |

**FACT** 59 deduplicated package edges; **234** import statements total.

## B. Cycles in A (list each cycle as A -> B -> ... -> A with one example file per edge)

**FACT** **7** distinct package-level cycles found (simple cycles, canonicalized by rotation).


### Cycle 1: backseat -> epoch -> backseat

- **backseat -> epoch** — `packages/infrastructure/backseat/src/seeds/horizon-document-spine.ts:37` imports `@eristack/epoch/backseat` (FACT)
- **epoch -> backseat** — `packages/service/epoch/src/backseat/epoch-routes.ts:1` imports `@eristack/backseat/adapters` (FACT)

### Cycle 2: backseat -> jwt-auth -> backseat

- **backseat -> jwt-auth** — `packages/infrastructure/backseat/src/seeds/horizon-document-spine.ts:54` imports `@eristack/jwt-auth/backseat` (FACT)
- **jwt-auth -> backseat** — `packages/service/jwt-auth/src/backseat/credential-store.ts:1` imports `@eristack/backseat/adapters` (FACT)

### Cycle 3: backseat -> jwt-auth -> data-grid -> backseat

- **backseat -> jwt-auth** — `packages/infrastructure/backseat/src/seeds/horizon-document-spine.ts:54` imports `@eristack/jwt-auth/backseat` (FACT)
- **jwt-auth -> data-grid** — `packages/service/jwt-auth/src/client/create-client.ts:13` imports `@eristack/data-grid` (FACT)
- **data-grid -> backseat** — `packages/service/data-grid/src/backseat/execute.ts:1` imports `@eristack/backseat` (FACT)

### Cycle 4: backseat -> pbac -> backseat

- **backseat -> pbac** — `packages/infrastructure/backseat/src/seeds/horizon-document-spine.ts:36` imports `@eristack/pbac/backseat` (FACT)
- **pbac -> backseat** — `packages/service/pbac/src/backseat/index.ts:1` imports `@eristack/backseat` (FACT)

### Cycle 5: backseat -> qups -> backseat

- **backseat -> qups** — `packages/infrastructure/backseat/src/seeds/horizon-document-spine.ts:38` imports `@eristack/qups/backseat` (FACT)
- **qups -> backseat** — `packages/capability/qups/src/backseat/index.ts:1` imports `@eristack/backseat` (FACT)

### Cycle 6: file-manager -> file-manager

- **file-manager -> file-manager** — `packages/service/file-manager/src/nest/index.ts:6` imports `@eristack/file-manager/express` (FACT)

### Cycle 7: payment-manager -> payment-manager

- **payment-manager -> payment-manager** — `packages/service/payment-manager/src/nest/index.ts:5` imports `@eristack/payment-manager/express` (FACT)


## C. Test-only edges and cycles

**FACT** **2** import statements in test/testing code.

| from | to | count | static | dynamic | type-only |
| --- | --- | ---: | ---: | ---: | ---: |
| financial-ledger | hash-chained-ledger | 1 | 1 | 0 | 0 |
| stock-movement | hash-chained-ledger | 1 | 1 | 0 | 0 |

### Test-only cycles

_None._


**FACT** Sum of test edge counts = **2** (= 2 statements).

## D. Peer-dependency edges and cycles

**FACT** Edges from `peerDependencies` keys starting with `@eristack/` in `packages/*/*/package.json` (**75** deduplicated package pairs).

| from | to | peer spec | package.json |
| --- | --- | --- | --- |
| abac | backseat | `@eristack/backseat` | `packages/service/abac/package.json` |
| backseat | abac | `@eristack/abac` | `packages/infrastructure/backseat/package.json` |
| backseat | data-grid | `@eristack/data-grid` | `packages/infrastructure/backseat/package.json` |
| backseat | doc-transitions | `@eristack/doc-transitions` | `packages/infrastructure/backseat/package.json` |
| backseat | entity-id | `@eristack/entity-id` | `packages/infrastructure/backseat/package.json` |
| backseat | epoch | `@eristack/epoch` | `packages/infrastructure/backseat/package.json` |
| backseat | jwt-auth | `@eristack/jwt-auth` | `packages/infrastructure/backseat/package.json` |
| backseat | pbac | `@eristack/pbac` | `packages/infrastructure/backseat/package.json` |
| backseat | qups | `@eristack/qups` | `packages/infrastructure/backseat/package.json` |
| backseat | rbac | `@eristack/rbac` | `packages/infrastructure/backseat/package.json` |
| backseat | timestamp | `@eristack/timestamp` | `packages/infrastructure/backseat/package.json` |
| comms | entity-id | `@eristack/entity-id` | `packages/service/comms/package.json` |
| currency-pair | money | `@eristack/money` | `packages/primitive/currency-pair/package.json` |
| data-grid | backseat | `@eristack/backseat` | `packages/service/data-grid/package.json` |
| data-grid | money | `@eristack/money` | `packages/service/data-grid/package.json` |
| data-grid | timestamp | `@eristack/timestamp` | `packages/service/data-grid/package.json` |
| doc-number | backseat | `@eristack/backseat` | `packages/capability/doc-number/package.json` |
| doc-number | data-grid | `@eristack/data-grid` | `packages/capability/doc-number/package.json` |
| doc-number | entity-id | `@eristack/entity-id` | `packages/capability/doc-number/package.json` |
| doc-number | timestamp | `@eristack/timestamp` | `packages/capability/doc-number/package.json` |
| doc-shell | design-system | `@eristack/design-system` | `packages/ui/doc-shell/package.json` |
| doc-shell | multitab | `@eristack/multitab` | `packages/ui/doc-shell/package.json` |
| doc-transitions | pbac | `@eristack/pbac` | `packages/capability/doc-transitions/package.json` |
| drizzle | backseat | `@eristack/backseat` | `packages/infrastructure/drizzle/package.json` |
| drizzle | doc-number | `@eristack/doc-number` | `packages/infrastructure/drizzle/package.json` |
| drizzle | entity-id | `@eristack/entity-id` | `packages/infrastructure/drizzle/package.json` |
| drizzle | epoch | `@eristack/epoch` | `packages/infrastructure/drizzle/package.json` |
| drizzle | jwt-auth | `@eristack/jwt-auth` | `packages/infrastructure/drizzle/package.json` |
| drizzle | rbac | `@eristack/rbac` | `packages/infrastructure/drizzle/package.json` |
| epoch | backseat | `@eristack/backseat` | `packages/service/epoch/package.json` |
| file-manager | backseat | `@eristack/backseat` | `packages/service/file-manager/package.json` |
| file-manager | entity-id | `@eristack/entity-id` | `packages/service/file-manager/package.json` |
| filter-builder | data-grid | `@eristack/data-grid` | `packages/ui/filter-builder/package.json` |
| filter-builder | form-ui | `@eristack/form-ui` | `packages/ui/filter-builder/package.json` |
| financial-ledger | backseat | `@eristack/backseat` | `packages/capability/financial-ledger/package.json` |
| financial-ledger | hash-chained-ledger | `@eristack/hash-chained-ledger` | `packages/capability/financial-ledger/package.json` |
| financial-ledger | money | `@eristack/money` | `packages/capability/financial-ledger/package.json` |
| fiscal-calendar | timestamp | `@eristack/timestamp` | `packages/primitive/fiscal-calendar/package.json` |
| form-ui | design-system | `@eristack/design-system` | `packages/ui/form-ui/package.json` |
| form-ui | money | `@eristack/money` | `packages/ui/form-ui/package.json` |
| form-ui | percent | `@eristack/percent` | `packages/ui/form-ui/package.json` |
| form-ui | timestamp | `@eristack/timestamp` | `packages/ui/form-ui/package.json` |
| hash-chained-ledger | backseat | `@eristack/backseat` | `packages/service/hash-chained-ledger/package.json` |
| hash-chained-ledger | entity-id | `@eristack/entity-id` | `packages/service/hash-chained-ledger/package.json` |
| jwt-auth | backseat | `@eristack/backseat` | `packages/service/jwt-auth/package.json` |
| jwt-auth | data-grid | `@eristack/data-grid` | `packages/service/jwt-auth/package.json` |
| jwt-auth | entity-id | `@eristack/entity-id` | `packages/service/jwt-auth/package.json` |
| line-grid | form-ui | `@eristack/form-ui` | `packages/ui/line-grid/package.json` |
| line-grid | money | `@eristack/money` | `packages/ui/line-grid/package.json` |
| line-grid | qups | `@eristack/qups` | `packages/ui/line-grid/package.json` |
| list-shell | data-grid | `@eristack/data-grid` | `packages/ui/list-shell/package.json` |
| list-shell | design-system | `@eristack/design-system` | `packages/ui/list-shell/package.json` |
| master-detail | list-shell | `@eristack/list-shell` | `packages/ui/master-detail/package.json` |
| opinion | pbac | `@eristack/pbac` | `packages/service/opinion/package.json` |
| opinion | rest | `@eristack/rest` | `packages/service/opinion/package.json` |
| outbox | entity-id | `@eristack/entity-id` | `packages/service/outbox/package.json` |
| payment-manager | backseat | `@eristack/backseat` | `packages/service/payment-manager/package.json` |
| payment-manager | entity-id | `@eristack/entity-id` | `packages/service/payment-manager/package.json` |
| payment-manager | money | `@eristack/money` | `packages/service/payment-manager/package.json` |
| pbac | backseat | `@eristack/backseat` | `packages/service/pbac/package.json` |
| policy-ui | pbac | `@eristack/pbac` | `packages/ui/policy-ui/package.json` |
| policy-ui | rbac | `@eristack/rbac` | `packages/ui/policy-ui/package.json` |
| qups | backseat | `@eristack/backseat` | `packages/capability/qups/package.json` |
| qups | entity-id | `@eristack/entity-id` | `packages/capability/qups/package.json` |
| qups | money | `@eristack/money` | `packages/capability/qups/package.json` |
| rbac | backseat | `@eristack/backseat` | `packages/service/rbac/package.json` |
| rounding-policy | money | `@eristack/money` | `packages/capability/rounding-policy/package.json` |
| stock-movement | backseat | `@eristack/backseat` | `packages/capability/stock-movement/package.json` |
| stock-movement | hash-chained-ledger | `@eristack/hash-chained-ledger` | `packages/capability/stock-movement/package.json` |
| tax | money | `@eristack/money` | `packages/capability/tax/package.json` |
| unlocode | iso-3166 | `@eristack/iso-3166` | `packages/registries/unlocode/package.json` |
| valuations | backseat | `@eristack/backseat` | `packages/capability/valuations/package.json` |
| valuations | entity-id | `@eristack/entity-id` | `packages/capability/valuations/package.json` |
| valuations | hash-chained-ledger | `@eristack/hash-chained-ledger` | `packages/capability/valuations/package.json` |
| valuations | money | `@eristack/money` | `packages/capability/valuations/package.json` |

### Peer-dependency cycles

**FACT** **9** distinct package-level cycles in the peer graph.


### Cycle 1: abac -> backseat -> abac

- **abac -> backseat** — `packages/service/abac/package.json:117` imports `@eristack/backseat` (FACT)
- **backseat -> abac** — `packages/infrastructure/backseat/package.json:165` imports `@eristack/abac` (FACT)

### Cycle 2: backseat -> data-grid -> backseat

- **backseat -> data-grid** — `packages/infrastructure/backseat/package.json:174` imports `@eristack/data-grid` (FACT)
- **data-grid -> backseat** — `packages/service/data-grid/package.json:162` imports `@eristack/backseat` (FACT)

### Cycle 3: backseat -> doc-transitions -> pbac -> backseat

- **backseat -> doc-transitions** — `packages/infrastructure/backseat/package.json:175` imports `@eristack/doc-transitions` (FACT)
- **doc-transitions -> pbac** — `packages/capability/doc-transitions/package.json:54` imports `@eristack/pbac` (FACT)
- **pbac -> backseat** — `packages/service/pbac/package.json:117` imports `@eristack/backseat` (FACT)

### Cycle 4: backseat -> epoch -> backseat

- **backseat -> epoch** — `packages/infrastructure/backseat/package.json:166` imports `@eristack/epoch` (FACT)
- **epoch -> backseat** — `packages/service/epoch/package.json:164` imports `@eristack/backseat` (FACT)

### Cycle 5: backseat -> jwt-auth -> backseat

- **backseat -> jwt-auth** — `packages/infrastructure/backseat/package.json:176` imports `@eristack/jwt-auth` (FACT)
- **jwt-auth -> backseat** — `packages/service/jwt-auth/package.json:162` imports `@eristack/backseat` (FACT)

### Cycle 6: backseat -> jwt-auth -> data-grid -> backseat

- **backseat -> jwt-auth** — `packages/infrastructure/backseat/package.json:176` imports `@eristack/jwt-auth` (FACT)
- **jwt-auth -> data-grid** — `packages/service/jwt-auth/package.json:154` imports `@eristack/data-grid` (FACT)
- **data-grid -> backseat** — `packages/service/data-grid/package.json:162` imports `@eristack/backseat` (FACT)

### Cycle 7: backseat -> pbac -> backseat

- **backseat -> pbac** — `packages/infrastructure/backseat/package.json:167` imports `@eristack/pbac` (FACT)
- **pbac -> backseat** — `packages/service/pbac/package.json:117` imports `@eristack/backseat` (FACT)

### Cycle 8: backseat -> qups -> backseat

- **backseat -> qups** — `packages/infrastructure/backseat/package.json:177` imports `@eristack/qups` (FACT)
- **qups -> backseat** — `packages/capability/qups/package.json:103` imports `@eristack/backseat` (FACT)

### Cycle 9: backseat -> rbac -> backseat

- **backseat -> rbac** — `packages/infrastructure/backseat/package.json:168` imports `@eristack/rbac` (FACT)
- **rbac -> backseat** — `packages/service/rbac/package.json:128` imports `@eristack/backseat` (FACT)


## E. Hub packages: for the 10 packages with the highest in-degree and the 10 with highest out-degree (A only)

**INFERENCE** In/out-degree here = sum of import-statement counts on incoming/outgoing package edges in section A (not number of distinct neighbors).

### Top 10 in-degree (targets)

| rank | package | in-degree (statement count) |
| ---: | --- | ---: |
| 1 | backseat | 108 |
| 2 | hash-chained-ledger | 33 |
| 3 | entity-id | 24 |
| 4 | money | 22 |
| 5 | data-grid | 18 |
| 6 | rest | 7 |
| 7 | pbac | 5 |
| 8 | timestamp | 4 |
| 9 | qups | 3 |
| 10 | epoch | 2 |

### Top 10 out-degree (importers)

| rank | package | out-degree (statement count) |
| ---: | --- | ---: |
| 1 | doc-number | 26 |
| 2 | financial-ledger | 23 |
| 3 | jwt-auth | 22 |
| 4 | valuations | 21 |
| 5 | stock-movement | 19 |
| 6 | qups | 18 |
| 7 | file-manager | 11 |
| 8 | payment-manager | 11 |
| 9 | hash-chained-ledger | 10 |
| 10 | data-grid | 8 |

## Blockers

_None._
