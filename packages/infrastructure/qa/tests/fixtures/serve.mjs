#!/usr/bin/env node
/**
 * Tiny static server for the QA fixture site.
 * PORT (default 4177). Special routes:
 *   GET /fail-500  → 500
 *   GET /api/missing → 404
 *   GET /api/mutate-state → { mutations }
 *   POST /api/mutate → increment mutations
 *   POST /api/mutate-reset → mutations = 0
 * Extensionless paths resolve to `.html` when the bare file is missing.
 */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "site");
const port = Number(process.env.PORT || process.argv[2] || 4177);

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

let mutations = 0;

function send(res, status, body, contentType) {
  res.writeHead(status, { "content-type": contentType });
  res.end(body);
}

function resolveSiteFile(rel) {
  const candidates = [rel];
  if (!path.extname(rel)) {
    candidates.push(`${rel}.html`, path.join(rel, "index.html"));
  }
  for (const candidate of candidates) {
    const file = path.normalize(path.join(root, candidate));
    if (!file.startsWith(root)) return { forbidden: true };
    if (fs.existsSync(file) && fs.statSync(file).isFile()) return { file };
  }
  return {};
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || "/", `http://127.0.0.1:${port}`);
  if (url.pathname === "/fail-500") {
    send(res, 500, "fixture 500", "text/plain; charset=utf-8");
    return;
  }
  if (url.pathname === "/api/missing") {
    send(res, 404, "missing", "text/plain; charset=utf-8");
    return;
  }
  if (url.pathname === "/api/mutate-state") {
    send(res, 200, JSON.stringify({ mutations }), "application/json; charset=utf-8");
    return;
  }
  if (url.pathname === "/api/mutate" && req.method === "POST") {
    mutations += 1;
    send(res, 200, JSON.stringify({ mutations }), "application/json; charset=utf-8");
    return;
  }
  if (url.pathname === "/api/mutate-reset" && req.method === "POST") {
    mutations = 0;
    send(res, 200, JSON.stringify({ mutations }), "application/json; charset=utf-8");
    return;
  }
  if (url.pathname === "/session-lost" || url.pathname === "/session-lost.html") {
    res.writeHead(302, { location: "/login.html" });
    res.end();
    return;
  }

  let rel = decodeURIComponent(url.pathname);
  if (rel.endsWith("/")) rel += "index.html";
  const resolved = resolveSiteFile(rel);
  if (resolved.forbidden) {
    send(res, 403, "forbidden", "text/plain; charset=utf-8");
    return;
  }
  if (!resolved.file) {
    send(res, 404, "not found", "text/plain; charset=utf-8");
    return;
  }
  fs.readFile(resolved.file, (err, data) => {
    if (err) {
      send(res, 404, "not found", "text/plain; charset=utf-8");
      return;
    }
    send(
      res,
      200,
      data,
      types[path.extname(resolved.file)] || "application/octet-stream",
    );
  });
});

server.listen(port, "127.0.0.1", () => {
  process.stdout.write(`qa-fixture listening on http://127.0.0.1:${port}\n`);
});
