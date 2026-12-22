#!/usr/bin/env node
/**
 * Tiny static server for the QA fixture site.
 * PORT (default 4177). Special routes:
 *   GET /fail-500  → 500
 *   GET /api/missing → 404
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

const server = http.createServer((req, res) => {
  const url = new URL(req.url || "/", `http://127.0.0.1:${port}`);
  if (url.pathname === "/fail-500") {
    res.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
    res.end("fixture 500");
    return;
  }
  if (url.pathname === "/api/missing") {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("missing");
    return;
  }

  let rel = decodeURIComponent(url.pathname);
  if (rel.endsWith("/")) rel += "index.html";
  const file = path.normalize(path.join(root, rel));
  if (!file.startsWith(root)) {
    res.writeHead(403);
    res.end("forbidden");
    return;
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      res.end("not found");
      return;
    }
    res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
});

server.listen(port, "127.0.0.1", () => {
  process.stdout.write(`qa-fixture listening on http://127.0.0.1:${port}\n`);
});
