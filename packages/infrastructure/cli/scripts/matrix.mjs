/**
 * Lockfile strategy: generated apps ship without a committed lockfile and are
 * their own pnpm workspace (`pnpm-workspace.yaml`). Each cell installs inside
 * that generated tree with:
 *   pnpm install --no-frozen-lockfile
 * The generated `pnpm-workspace.yaml` makes the temp app its own workspace, so
 * this install does not attach to business-libs (root lockfile stays untouched).
 * `--no-frozen-lockfile` lets pnpm write `pnpm-lock.yaml` in the temp app on
 * first install; later commands in the same cell reuse that lockfile. The
 * business-libs root is never installed by this script.
 *
 * Usage:
 *   node scripts/matrix.mjs --set phase1|pairwise|options-pairwise|modules-options|full-options [--cell <id>] [--json]
 */
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const MATRIX_DB = process.env.ERISTACK_MATRIX_DB?.trim() || "eristack_cli_matrix";
// The name is interpolated into DROP/CREATE DATABASE, so accept plain identifiers only.
if (!/^eristack_cli_[a-z0-9_]+$/.test(MATRIX_DB)) {
  throw new Error(`ERISTACK_MATRIX_DB must match eristack_cli_[a-z0-9_]+, got ${MATRIX_DB}`);
}
const here = path.dirname(fileURLToPath(import.meta.url));
const cliRoot = path.resolve(here, "..");
const repoRoot = path.resolve(cliRoot, "../../..");
const answersPath = path.join(cliRoot, "tests/matrix.answers.json");

export function parseMatrixArgs(argv) {
  const out = { set: undefined, cell: undefined, json: false, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--json") out.json = true;
    else if (arg === "--help" || arg === "-h") out.help = true;
    else if (arg === "--set") out.set = argv[++i];
    else if (arg === "--cell") out.cell = argv[++i];
    else throw new Error(`Unknown argument ${arg}`);
  }
  return out;
}

export function loadMatrixSet(setId, options = {}) {
  const file = options.answersPath ?? answersPath;
  const parsed = JSON.parse(readFileSync(file, "utf8"));
  const cells =
    parsed.set === setId
      ? parsed.cells
      : parsed.sets?.[setId]?.cells;
  if (!Array.isArray(cells) || cells.length === 0) {
    throw new Error(`Unknown matrix set ${setId}`);
  }
  const ids = new Set();
  for (const cell of cells) {
    if (!cell?.id || !cell.answers) {
      throw new Error("Each matrix cell needs id and answers");
    }
    if (ids.has(cell.id)) throw new Error(`Duplicate matrix cell ${cell.id}`);
    ids.add(cell.id);
  }
  return { set: setId, cells };
}

export function selectCells(doc, cellId) {
  if (!cellId) return doc.cells;
  const match = doc.cells.filter((cell) => cell.id === cellId);
  if (match.length === 0) {
    throw new Error(`Unknown matrix cell ${cellId}`);
  }
  return match;
}

export function formatResultTable(results) {
  const idWidth = Math.max(4, ...results.map((row) => row.id.length));
  const statusWidth = 6;
  const header = `${"CELL".padEnd(idWidth)}  ${"STATUS".padEnd(statusWidth)}  DETAIL`;
  const lines = [header];
  for (const row of results) {
    const detail = row.detail ? String(row.detail).replaceAll("\n", " ") : "";
    lines.push(
      `${row.id.padEnd(idWidth)}  ${row.status.padEnd(statusWidth)}  ${detail}`.trimEnd(),
    );
  }
  const green = results.filter((row) => row.status === "green").length;
  lines.push(`${green}/${results.length} green`);
  return `${lines.join("\n")}\n`;
}

function log(json, text) {
  process.stderr.write(text.endsWith("\n") ? text : `${text}\n`);
  if (!json) {
    // table/progress also mirrored to stdout when not in JSON mode, after the run
  }
}

function run(cwd, command, args, env, json) {
  log(json, `$ ${command} ${args.join(" ")}  (cwd=${cwd})`);
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    env: { ...process.env, ...env },
  });
  if (result.status !== 0) {
    throw new Error(
      `${command} ${args.join(" ")} failed (${result.status})\n${result.stdout}\n${result.stderr}`,
    );
  }
  return result;
}

async function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        server.close();
        reject(new Error("no port"));
        return;
      }
      const port = address.port;
      server.close((error) => (error ? reject(error) : resolve(port)));
    });
  });
}

function loadPg() {
  const require = createRequire(path.join(repoRoot, "package.json"));
  try {
    return require("pg");
  } catch {
    const fallback = createRequire(
      path.join(repoRoot, "packages/groups/drizzle/package.json"),
    );
    return fallback("pg");
  }
}

function sourceDatabaseUrl() {
  const fromEnv = process.env.DATABASE_URL?.trim();
  if (fromEnv) return fromEnv;
  return "postgres://localhost:5432/postgres";
}

function withDatabaseName(urlString, database) {
  const url = new URL(urlString);
  url.pathname = `/${database}`;
  return url.toString();
}

function adminDatabaseUrl(urlString) {
  const url = new URL(urlString);
  if (!url.pathname || url.pathname === "/" || url.pathname === `/${MATRIX_DB}`) {
    url.pathname = "/postgres";
  }
  return url.toString();
}

async function withAdminClient(work) {
  const { Client } = loadPg();
  const client = new Client({ connectionString: adminDatabaseUrl(sourceDatabaseUrl()) });
  await client.connect();
  try {
    return await work(client);
  } finally {
    await client.end();
  }
}

async function dropMatrixDatabase() {
  await withAdminClient(async (client) => {
    await client.query(
      `SELECT pg_terminate_backend(pid)
       FROM pg_stat_activity
       WHERE datname = $1 AND pid <> pg_backend_pid()`,
      [MATRIX_DB],
    );
    await client.query(`DROP DATABASE IF EXISTS ${MATRIX_DB}`);
  });
}

async function createMatrixDatabase() {
  await dropMatrixDatabase();
  await withAdminClient(async (client) => {
    await client.query(`CREATE DATABASE ${MATRIX_DB}`);
  });
}

// Browsers resolve *.localhost to this machine, so a React cell can be opened on a tenant host.
function tenancyBaseDomain(cell) {
  const browser = cell.answers.frontend === "react" && cell.answers.gateway !== "vercel";
  return browser ? "localhost" : "example.com";
}

function browserUrl(cell, port) {
  const tenantHost =
    cell.answers.tenancy === "schema-per-tenant" && tenancyBaseDomain(cell) === "localhost";
  return `http://${tenantHost ? "acme.localhost" : "127.0.0.1"}:${port}`;
}

function tenancyEnv(cell) {
  if (cell.answers.tenancy !== "schema-per-tenant") return {};
  const env = {
    TENANCY_BASE_DOMAIN: tenancyBaseDomain(cell),
    OPERATOR_TOKEN: "matrix-operator-token-matrix-operator",
  };
  if (cell.answers.gateway === "vercel") {
    env.TENANT_GATEWAY_SECRET = "matrix-gateway-secret-matrix-gateway";
  }
  return env;
}

function paymentsEnv(cell) {
  const modules = Array.isArray(cell.answers.modules) ? cell.answers.modules : [];
  if (!modules.includes("payments")) return {};
  return {
    PAYMENTS_WEBHOOK_SECRET: "matrix-payments-webhook-secret-matrix",
  };
}

function signInEnv(cell) {
  const signIn = Array.isArray(cell.answers.signIn) ? cell.answers.signIn : [];
  const env = {};
  if (signIn.includes("oauth-client")) {
    env.OAUTH_USE_MEMORY_IDP = "1";
  }
  if (signIn.includes("magic-link")) {
    env.COMMS_USE_MEMORY = "1";
    env.MAGIC_LINK_CAPTURE = "1";
  }
  if (signIn.includes("api-keys")) {
    env.API_KEY_PEPPER = "matrix-api-key-pepper-matrix-api-key";
  }
  return env;
}

function sqliteEnv(tempRoot, cell) {
  return {
    APP_DB_DIALECT: "sqlite",
    DATABASE_URL: "",
    JWT_ACCESS_SECRET: "matrix-access-secret-matrix-access-secret",
    TURBO_CACHE_DIR: path.join(tempRoot, "turbo-cache"),
    SQLITE_PATH: path.join(tempRoot, "control.sqlite"),
    TENANCY_SQLITE_DIR: path.join(tempRoot, "tenants"),
    ...tenancyEnv(cell),
    ...signInEnv(cell),
    ...paymentsEnv(cell),
  };
}

function postgresEnv(tempRoot, databaseUrl, cell) {
  return {
    APP_DB_DIALECT: "pgsql",
    DATABASE_URL: databaseUrl,
    JWT_ACCESS_SECRET: "matrix-access-secret-matrix-access-secret",
    TURBO_CACHE_DIR: path.join(tempRoot, "turbo-cache"),
    ...tenancyEnv(cell),
    ...signInEnv(cell),
    ...paymentsEnv(cell),
  };
}

function effectiveAnswers(cell) {
  const answers = {
    ...cell.answers,
    modules: Array.isArray(cell.answers.modules) ? [...cell.answers.modules] : [],
    signIn: Array.isArray(cell.answers.signIn) ? [...cell.answers.signIn] : [],
    project: { ...cell.answers.project },
  };
  for (const capability of cell.addAfter ?? []) {
    if (capability === "tenancy") answers.tenancy = "schema-per-tenant";
    else if (capability === "gateway") {
      answers.tenancy = "schema-per-tenant";
      answers.gateway = "vercel";
    } else if (capability === "abac") answers.authorization = "rbac-abac";
    else if (capability === "oauth-client" || capability === "magic-link" || capability === "api-keys") {
      if (!answers.signIn.includes(capability)) answers.signIn.push(capability);
    } else if (capability === "qa") {
      answers.qa = "playwright";
    } else if (!answers.modules.includes(capability)) {
      answers.modules.push(capability);
    }
  }
  answers.modules.sort();
  answers.signIn.sort();
  return answers;
}

function runAddCapabilities(cell, appDir, json) {
  const cliJs = path.join(cliRoot, "dist/cli.js");
  for (const capability of cell.addAfter ?? []) {
    run(
      appDir,
      process.execPath,
      [
        cliJs,
        "add",
        capability,
        "--cwd",
        appDir,
        "--json",
        "--no-install",
        "--link-workspace",
        repoRoot,
      ],
      {},
      json,
    );
  }
}

function generateApp(cell, tempRoot, json) {
  const answersFile = path.join(tempRoot, "answers.json");
  writeFileSync(answersFile, `${JSON.stringify(cell.answers, null, 2)}\n`);
  const appDir = path.join(tempRoot, "app");
  const cliJs = path.join(cliRoot, "dist/cli.js");
  if (!existsSync(cliJs)) {
    throw new Error("CLI dist/cli.js is missing — build @eristack/cli first");
  }
  run(
    tempRoot,
    process.execPath,
    [
      cliJs,
      "init",
      appDir,
      "--answers",
      answersFile,
      "--yes",
      "--json",
      "--no-install",
      "--no-git",
      "--link-workspace",
      repoRoot,
    ],
    {},
    json,
  );
  return appDir;
}

function writeVercelBoot(appDir) {
  const bootPath = path.join(appDir, "apps/api/matrix-boot-vercel.mjs");
  writeFileSync(
    bootPath,
    `import { createServer } from "node:http";
import handler from "./api/index.ts";

const port = Number(process.env.PORT ?? 3001);
createServer((req, res) => {
  void Promise.resolve(handler(req, res));
}).listen(port, "127.0.0.1");
`,
  );
  return bootPath;
}

function collectStdio(child) {
  let stderr = "";
  child.stderr?.on("data", (chunk) => {
    stderr += String(chunk);
  });
  child.stdout?.on("data", (chunk) => {
    stderr += String(chunk);
  });
  return () => stderr;
}

async function bootApi(cell, appDir, env) {
  const port = await freePort();
  const projectName = cell.answers.project.name;
  const childEnv = { ...process.env, ...env, PORT: String(port) };
  let child;
  if (cell.answers.deploy === "vercel") {
    writeVercelBoot(appDir);
    child = spawn("pnpm", ["exec", "tsx", "matrix-boot-vercel.mjs"], {
      cwd: path.join(appDir, "apps/api"),
      env: childEnv,
      stdio: "pipe",
    });
  } else {
    child = spawn("pnpm", ["--filter", `@${projectName}/api`, "start"], {
      cwd: appDir,
      env: childEnv,
      stdio: "pipe",
    });
  }
  return { child, port, stderr: collectStdio(child) };
}

async function waitForUrl(url, timeoutMs = 60_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // still booting
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`URL ${url} did not become ready`);
}

async function bootWebPreview(cell, appDir, env, apiPort) {
  const port = await freePort();
  const projectName = cell.answers.project.name;
  const child = spawn(
    "pnpm",
    [
      "--filter",
      `@${projectName}/web`,
      "exec",
      "vite",
      "preview",
      "--host",
      "127.0.0.1",
      "--port",
      String(port),
    ],
    {
      cwd: appDir,
      env: {
        ...process.env,
        ...env,
        ...(apiPort
          ? { API_PROXY_TARGET: `http://127.0.0.1:${apiPort}` }
          : {}),
      },
      stdio: "pipe",
    },
  );
  return { child, port, stderr: collectStdio(child) };
}

function playwrightBin() {
  return path.join(repoRoot, "packages/infrastructure/qa/node_modules/.bin/playwright");
}

function qaWanted(cell) {
  return cell.answers.qa === "playwright";
}

function installPlaywrightChromium(appDir, env, json) {
  try {
    run(
      path.join(appDir, "apps/web"),
      "pnpm",
      ["exec", "playwright", "install", "chromium"],
      env,
      json,
    );
    return true;
  } catch (error) {
    log(
      json,
      `playwright install chromium failed; falling back to --list\n${
        error instanceof Error ? error.message : String(error)
      }`,
    );
    return false;
  }
}

function runWebQa(appDir, webUrl, env, json, options = {}) {
  const args = options.listOnly
    ? ["test", "--list"]
    : options.crawlOnly
      ? ["test", "qa/crawl.spec.ts", "qa/sign-in.spec.ts"]
      : ["test"];
  run(
    path.join(appDir, "apps/web"),
    playwrightBin(),
    args,
    {
      ...env,
      QA_BASE_URL: webUrl,
      QA_USER: "smoke",
      QA_PASSWORD: "smoke-password",
    },
    json,
  );
}

async function runReactQaPass(cell, appDir, env, json, options) {
  const { dataSource, apiPort, mark, browsersReady } = options;
  mark(dataSource === "backseat" ? "web-build-backseat" : "web-build");
  run(
    appDir,
    "pnpm",
    ["--filter", `@${cell.answers.project.name}/web`, "build"],
    {
      ...env,
      VITE_DATA_SOURCE: dataSource,
    },
    json,
  );

  mark(dataSource === "backseat" ? "web-preview-backseat" : "web-preview");
  const preview = await bootWebPreview(cell, appDir, env, apiPort);
  const webUrl = `http://127.0.0.1:${preview.port}`;
  try {
    await waitForUrl(webUrl);
    if (qaWanted(cell)) {
      mark(dataSource === "backseat" ? "qa-backseat" : "qa");
      runWebQa(appDir, browserUrl(cell, preview.port), env, json, {
        crawlOnly: cell.id.startsWith("p4-qa"),
        listOnly: browsersReady === false,
      });
    }
  } catch (error) {
    throw new Error(
      `${error instanceof Error ? error.message : String(error)}\n${preview.stderr()}`,
    );
  } finally {
    preview.child.kill("SIGTERM");
    rmSync(path.join(appDir, "apps/web/qa/.auth"), { recursive: true, force: true });
  }
}

async function bootGateway(cell, appDir, env, apiPort) {
  const port = await freePort();
  const projectName = cell.answers.project.name;
  const child = spawn("pnpm", ["--filter", `@${projectName}/gateway`, "start"], {
    cwd: appDir,
    env: {
      ...process.env,
      ...env,
      PORT: String(port),
      GATEWAY_API_UPSTREAM: `http://127.0.0.1:${apiPort}`,
    },
    stdio: "pipe",
  });
  return { child, port, stderr: collectStdio(child) };
}

async function loadHttpFlow() {
  const href = pathToFileURL(path.join(cliRoot, "tests/support/http-flow.ts")).href;
  try {
    return await import(href);
  } catch {
    const runner = `
      import { runDocumentHttpFlow, waitForHealth } from ${JSON.stringify(href)};
      const baseUrl = process.env.MATRIX_BASE_URL;
      await waitForHealth(baseUrl);
      await runDocumentHttpFlow(baseUrl);
    `;
    return {
      waitForHealth: async (baseUrl) => {
        const result = spawnSync(
          process.execPath,
          ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", `
            import { waitForHealth } from ${JSON.stringify(href)};
            await waitForHealth(process.env.MATRIX_BASE_URL);
          `],
          { encoding: "utf8", env: { ...process.env, MATRIX_BASE_URL: baseUrl } },
        );
        if (result.status !== 0) {
          throw new Error(result.stderr || result.stdout || "waitForHealth failed");
        }
      },
      waitForHealthHost: async (baseUrl, host, pathPrefix) => {
        const result = spawnSync(
          process.execPath,
          ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", `
            import { waitForHealthHost } from ${JSON.stringify(href)};
            await waitForHealthHost(process.env.MATRIX_BASE_URL, process.env.MATRIX_HOST, process.env.MATRIX_PATH_PREFIX ?? "");
          `],
          {
            encoding: "utf8",
            env: {
              ...process.env,
              MATRIX_BASE_URL: baseUrl,
              MATRIX_HOST: host,
              MATRIX_PATH_PREFIX: pathPrefix ?? "",
            },
          },
        );
        if (result.status !== 0) {
          throw new Error(result.stderr || result.stdout || "waitForHealthHost failed");
        }
      },
      runDocumentHttpFlow: async (baseUrl) => {
        const result = spawnSync(
          process.execPath,
          ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", runner],
          { encoding: "utf8", env: { ...process.env, MATRIX_BASE_URL: baseUrl } },
        );
        if (result.status !== 0) {
          throw new Error(result.stderr || result.stdout || "HTTP flow failed");
        }
      },
      runTenancyHttpFlow: async (apiBaseUrl, options) => {
        const result = spawnSync(
          process.execPath,
          ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", `
            import { runTenancyHttpFlow } from ${JSON.stringify(href)};
            await runTenancyHttpFlow(process.env.MATRIX_API_URL, {
              operatorToken: process.env.MATRIX_OPERATOR_TOKEN,
              gatewayBaseUrl: process.env.MATRIX_GATEWAY_URL || undefined,
            });
          `],
          {
            encoding: "utf8",
            env: {
              ...process.env,
              MATRIX_API_URL: apiBaseUrl,
              MATRIX_OPERATOR_TOKEN: options.operatorToken,
              MATRIX_GATEWAY_URL: options.gatewayBaseUrl ?? "",
            },
          },
        );
        if (result.status !== 0) {
          throw new Error(result.stderr || result.stdout || "Tenancy HTTP flow failed");
        }
      },
    };
  }
}

async function probeSiblingOrm(cell, appDir, env, documentId, json) {
  const dbDir = path.join(appDir, "packages/db");
  if (cell.answers.orm === "drizzle") {
    run(dbDir, "pnpm", ["prisma:prepare"], env, json);
    const probePath = path.join(dbDir, "matrix-sibling-probe.mjs");
    writeFileSync(
      probePath,
      `import { readDocumentWithPrisma } from "./src/sibling-prisma.ts";
const row = await readDocumentWithPrisma(process.env.MATRIX_DOCUMENT_ID);
if (!row) throw new Error("Prisma sibling did not see the Drizzle document");
if (row.id !== process.env.MATRIX_DOCUMENT_ID) {
  throw new Error("Prisma sibling document id mismatch");
}
`,
    );
    const result = spawnSync("pnpm", ["exec", "tsx", "matrix-sibling-probe.mjs"], {
      cwd: dbDir,
      encoding: "utf8",
      env: { ...process.env, ...env, MATRIX_DOCUMENT_ID: documentId },
    });
    if (result.status !== 0) {
      throw new Error(
        `Prisma sibling probe failed\n${result.stdout}\n${result.stderr}`,
      );
    }
    return;
  }
  const probePath = path.join(dbDir, "matrix-sibling-probe.mjs");
  writeFileSync(
    probePath,
    `import { readDocumentWithDrizzle } from "./src/sibling-drizzle.ts";
const row = await readDocumentWithDrizzle(process.env.MATRIX_DOCUMENT_ID);
if (!row) throw new Error("Drizzle sibling did not see the Prisma document");
if (row.id !== process.env.MATRIX_DOCUMENT_ID) {
  throw new Error("Drizzle sibling document id mismatch");
}
`,
  );
  const result = spawnSync("pnpm", ["exec", "tsx", "matrix-sibling-probe.mjs"], {
    cwd: dbDir,
    encoding: "utf8",
    env: { ...process.env, ...env, MATRIX_DOCUMENT_ID: documentId },
  });
  if (result.status !== 0) {
    throw new Error(
      `Drizzle sibling probe failed\n${result.stdout}\n${result.stderr}`,
    );
  }
}

async function runCell(cell, databaseUrl, json) {
  const tempRoot = path.join(
    repoRoot,
    ".tmp-smoke",
    `matrix-${cell.id}-${randomBytes(4).toString("hex")}`,
  );
  mkdirSync(tempRoot, { recursive: true });
  let child;
  let gatewayChild;
  let webChild;
  const steps = [];
  const mark = (name) => {
    steps.push(name);
    log(json, `[${cell.id}] ${name}`);
  };
  try {
    mark("generate");
    const appDir = generateApp(cell, tempRoot, json);
    const active = { ...cell, answers: effectiveAnswers(cell) };

    if (Array.isArray(cell.addAfter) && cell.addAfter.length > 0) {
      mark("add");
      runAddCapabilities(cell, appDir, json);
    }

    mark("install");
    run(
      appDir,
      "pnpm",
      ["install", "--no-frozen-lockfile"],
      sqliteEnv(tempRoot, active),
      json,
    );

    let browsersReady = true;
    if (qaWanted(active)) {
      mark("playwright-install");
      browsersReady = installPlaywrightChromium(
        appDir,
        sqliteEnv(tempRoot, active),
        json,
      );
    }

    mark("schema-check");
    run(appDir, "pnpm", ["schema:check"], sqliteEnv(tempRoot, active), json);

    mark("typecheck");
    run(appDir, "pnpm", ["typecheck"], sqliteEnv(tempRoot, active), json);

    mark("test");
    run(appDir, "pnpm", ["test"], sqliteEnv(tempRoot, active), json);

    if (cell.doctor) {
      mark("doctor");
      const cliJs = path.join(cliRoot, "dist/cli.js");
      const doctor = spawnSync(
        process.execPath,
        [cliJs, "doctor", "--cwd", appDir, "--json"],
        { encoding: "utf8" },
      );
      if (doctor.status !== 0) {
        throw new Error(`doctor failed\n${doctor.stdout}\n${doctor.stderr}`);
      }
      const report = JSON.parse(doctor.stdout);
      if (report.errors !== 0) {
        throw new Error(`doctor reported ${report.errors} errors`);
      }
      return { id: cell.id, status: "green", steps, detail: "" };
    }

    const backseatFirst = active.answers.buildOrder === "backseat-first";
    if (backseatFirst && active.answers.frontend === "react") {
      await runReactQaPass(active, appDir, sqliteEnv(tempRoot, active), json, {
        dataSource: "backseat",
        apiPort: undefined,
        mark,
        browsersReady,
      });
    }

    mark("migrate");
    await createMatrixDatabase();
    const pgEnv = postgresEnv(tempRoot, databaseUrl, active);
    if (active.answers.orm === "prisma") {
      run(
        path.join(appDir, "packages/db"),
        "pnpm",
        ["db:migrate"],
        pgEnv,
        json,
      );
    } else if (active.answers.tenancy !== "schema-per-tenant") {
      run(
        path.join(appDir, "packages/db"),
        "pnpm",
        ["exec", "drizzle-kit", "migrate", "--config", "drizzle.config.pgsql.ts"],
        pgEnv,
        json,
      );
    }

    mark("boot");
    const boot = await bootApi(active, appDir, pgEnv);
    child = boot.child;
    const httpFlow = await loadHttpFlow();
    const baseUrl = `http://127.0.0.1:${boot.port}`;
    try {
      await httpFlow.waitForHealth(baseUrl);
    } catch (error) {
      throw new Error(
        `${error instanceof Error ? error.message : String(error)}\n${boot.stderr()}`,
      );
    }

    mark("http");
    if (active.answers.tenancy === "schema-per-tenant") {
      let gatewayBaseUrl;
      if (active.answers.gateway === "vercel") {
        const gateway = await bootGateway(active, appDir, pgEnv, boot.port);
        gatewayChild = gateway.child;
        gatewayBaseUrl = `http://127.0.0.1:${gateway.port}`;
      }
      try {
        if (gatewayBaseUrl) {
          await httpFlow.waitForHealthHost(gatewayBaseUrl, "acme.example.com", "/api");
        }
        await httpFlow.runTenancyHttpFlow(baseUrl, {
          baseDomain: tenancyBaseDomain(active),
          operatorToken: pgEnv.OPERATOR_TOKEN,
          gatewayBaseUrl,
        });
      } catch (error) {
        throw new Error(
          `${error instanceof Error ? error.message : String(error)}\n${boot.stderr()}`,
        );
      }
    } else {
      const flow = await httpFlow.runDocumentHttpFlow(baseUrl);

      const modules = Array.isArray(active.answers.modules) ? active.answers.modules : [];
      if (modules.includes("accounting")) {
        await httpFlow.runAccountingHttpFlow(baseUrl);
      }
      if (modules.includes("inventory")) {
        await httpFlow.runInventoryHttpFlow(baseUrl, active.answers.costing);
      }
      if (modules.includes("payments")) {
        await httpFlow.runPaymentsHttpFlow(baseUrl, {
          webhookSecret: pgEnv.PAYMENTS_WEBHOOK_SECRET,
        });
      }
      if (modules.includes("messaging")) {
        await httpFlow.runMessagingHttpFlow(baseUrl);
      }
      if (modules.includes("files")) {
        await httpFlow.runFilesHttpFlow(baseUrl);
      }

      if (active.answers.sibling === "other") {
        mark("sibling");
        await probeSiblingOrm(active, appDir, pgEnv, flow.documentId, json);
      }
      const signIn = Array.isArray(active.answers.signIn) ? active.answers.signIn : [];
      try {
        if (signIn.includes("oauth-client")) {
          await httpFlow.runOAuthHttpFlow(baseUrl);
        }
        if (signIn.includes("magic-link")) {
          await httpFlow.runMagicLinkHttpFlow(baseUrl);
        }
        if (signIn.includes("api-keys")) {
          await httpFlow.runApiKeyHttpFlow(baseUrl);
        }
        if (active.answers.authorization === "rbac-abac") {
          await httpFlow.runAbacHttpFlow(baseUrl, flow.documentId);
        }
      } catch (error) {
        throw new Error(
          `${error instanceof Error ? error.message : String(error)}\n${boot.stderr()}`,
        );
      }
    }

    if (cell.doctorAfterHttp) {
      mark("doctor");
      const cliJs = path.join(cliRoot, "dist/cli.js");
      const doctor = spawnSync(
        process.execPath,
        [cliJs, "doctor", "--cwd", appDir, "--json"],
        { encoding: "utf8" },
      );
      if (doctor.status !== 0) {
        throw new Error(`doctor failed\n${doctor.stdout}\n${doctor.stderr}`);
      }
      const report = JSON.parse(doctor.stdout);
      if (report.errors !== 0) {
        throw new Error(`doctor reported ${report.errors} errors`);
      }
    }

    if (active.answers.frontend === "react") {
      if (backseatFirst) {
        await runReactQaPass(active, appDir, pgEnv, json, {
          dataSource: "api",
          apiPort: boot.port,
          mark,
          browsersReady,
        });
      } else {
        mark("web-build");
        run(
          appDir,
          "pnpm",
          ["--filter", `@${active.answers.project.name}/web`, "build"],
          pgEnv,
          json,
        );

        mark("web-preview");
        const preview = await bootWebPreview(active, appDir, pgEnv, boot.port);
        webChild = preview.child;
        const webUrl = `http://127.0.0.1:${preview.port}`;
        try {
          await waitForUrl(webUrl);
        } catch (error) {
          throw new Error(
            `${error instanceof Error ? error.message : String(error)}\n${preview.stderr()}`,
          );
        }

        if (qaWanted(active)) {
          mark("qa");
          // --link-workspace points @eristack/qa at this repo, which resolves
          // @playwright/test from business-libs. Use that same binary so Playwright
          // does not load two copies of test().
          runWebQa(appDir, browserUrl(active, preview.port), pgEnv, json, {
            crawlOnly: active.id.startsWith("p4-qa"),
            listOnly: browsersReady === false,
          });
        }
      }
    }

    return { id: cell.id, status: "green", steps, detail: "" };
  } catch (error) {
    return {
      id: cell.id,
      status: "red",
      steps,
      detail: error instanceof Error ? error.message : String(error),
    };
  } finally {
    child?.kill("SIGTERM");
    gatewayChild?.kill("SIGTERM");
    webChild?.kill("SIGTERM");
    rmSync(tempRoot, { recursive: true, force: true });
  }
}

export async function runMatrix(argv = process.argv.slice(2)) {
  const args = parseMatrixArgs(argv);
  if (args.help || !args.set) {
    const usage =
      "Usage: node scripts/matrix.mjs --set phase1|pairwise|options-pairwise|modules-options|full-options [--cell <id>] [--json]\n";
    if (args.json) process.stdout.write(`${JSON.stringify({ error: usage.trim() })}\n`);
    else process.stderr.write(usage);
    return args.help ? 0 : 1;
  }

  const doc = loadMatrixSet(args.set);
  const cells = selectCells(doc, args.cell);
  const databaseUrl = withDatabaseName(sourceDatabaseUrl(), MATRIX_DB);
  const results = [];

  try {
    await createMatrixDatabase();
    for (const cell of cells) {
      results.push(await runCell(cell, databaseUrl, args.json));
    }
  } finally {
    try {
      await dropMatrixDatabase();
    } catch (error) {
      log(
        args.json,
        `Failed to drop ${MATRIX_DB}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  const ok = results.every((row) => row.status === "green") && results.length === cells.length;
  if (args.json) {
    process.stdout.write(
      `${JSON.stringify({ set: args.set, ok, cells: results }, null, 2)}\n`,
    );
  } else {
    process.stdout.write(formatResultTable(results));
    for (const row of results) {
      if (row.status === "red") {
        process.stderr.write(`\n[${row.id}] ${row.detail}\n`);
      }
    }
  }
  return ok ? 0 : 1;
}

const entry = process.argv[1];
if (entry && path.resolve(entry) === fileURLToPath(import.meta.url)) {
  runMatrix().then(
    (code) => {
      process.exit(code);
    },
    (error) => {
      process.stderr.write(`${error instanceof Error ? error.stack : String(error)}\n`);
      process.exit(1);
    },
  );
}
